// @vitest-environment happy-dom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ConfirmationDialogContext } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppStore } from '@/store'
import { TEST_REPO } from '@/store/repos/repo.test-fixture'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import { useWorkspaceSessionRename } from '../../workspace-card/activity/use-workspace-session-rename'
import { WorkspaceSessionRenameInput } from '../../workspace-card/activity/WorkspaceSessionRenameInput'
import { subscribeWorkspaceSessionRenamed } from '../../workspace-card/activity/workspace-session-rename'
import WorktreeContextMenu from './WorktreeContextMenu'

const rpc = vi.fn<(target: unknown, method: string, params: unknown) => Promise<unknown>>()

vi.mock('@/runtime/rpc/calls/runtime-rpc-call', () => ({
  callRuntimeRpc: (target: unknown, method: string, params: unknown) => rpc(target, method, params)
}))

vi.mock('@/runtime/native-chat/host-capabilities/structured-agent-session-host-support', () => ({
  supportsStructuredAgentSessionRename: async () => true
}))

const WORKTREE_ID = `${TEST_REPO.id}::/folder`

// The menu's Delete chat item needs a confirmation provider; these tests never confirm.
const declineConfirmation = async (): Promise<boolean> => false

beforeAll(async () => {
  await import('./WorktreeContextMenuPopup')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  rpc.mockReset()
  useAppStore.setState(useAppStore.getInitialState(), true)
})

/** A sidebar session row reduced to what rename needs: its marker attributes and its name. */
function Row({
  paneKey,
  name,
  saved = false
}: {
  paneKey: string
  name: string
  saved?: boolean
}): React.JSX.Element {
  const rename = useWorkspaceSessionRename({
    worktreeId: WORKTREE_ID,
    paneKey,
    currentName: name
  })
  return (
    <div
      data-workspace-agent-row=""
      data-agent-row-saved={saved ? '' : undefined}
      data-agent-pane-key={paneKey}
    >
      {rename.isEditing ? <WorkspaceSessionRenameInput rename={rename} name={name} /> : name}
    </div>
  )
}

function setup(
  row: React.ReactElement,
  openTab?: { id: string; sessionId: string }
): { setTitle: ReturnType<typeof vi.fn> } {
  const worktree = makeWorktree({
    id: WORKTREE_ID,
    repoId: TEST_REPO.id,
    displayName: 'Folder Workspace'
  })
  const setTitle = vi.fn()
  useAppStore.setState({
    repos: [TEST_REPO],
    worktreesByRepo: { [TEST_REPO.id]: [worktree] },
    unifiedTabsByWorktree: openTab
      ? ({
          [worktree.id]: [
            { id: openTab.id, contentType: 'agent-session', entityId: openTab.sessionId }
          ]
        } as never)
      : {},
    setTabCustomTitle: setTitle
  })
  render(
    <ConfirmationDialogContext.Provider value={declineConfirmation}>
      <TooltipProvider>
        <WorktreeContextMenu worktree={worktree}>
          <div>
            <span>Folder Workspace</span>
            {row}
          </div>
        </WorktreeContextMenu>
      </TooltipProvider>
    </ConfirmationDialogContext.Provider>
  )
  return { setTitle }
}

// Why the clock jump: the menu swallows clicks that land right after it opens.
function choose(item: HTMLElement): void {
  const later = Date.now() + 10_000
  vi.spyOn(Date, 'now').mockReturnValue(later)
  fireEvent.click(item)
}

async function startRename(label: string): Promise<HTMLInputElement> {
  fireEvent.contextMenu(screen.getByText(label))
  choose(await screen.findByRole('menuitem', { name: 'Rename chat' }))
  const input = await screen.findByRole('textbox', { name: `Rename chat ${label}` })
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('rename box is not an input')
  }
  return input
}

describe('WorktreeContextMenu session rename', () => {
  it('edits an open chat in place and saves it through its tab', async () => {
    const spies = setup(<Row paneKey={chatPaneKey('s1')} name="Live chat" />, {
      id: 'tab-1',
      sessionId: 's1'
    })
    const input = await startRename('Live chat')
    expect(input.value).toBe('Live chat')

    fireEvent.change(input, { target: { value: '  Release notes  ' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(spies.setTitle).toHaveBeenCalledWith('tab-1', 'Release notes')
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
    expect(rpc).not.toHaveBeenCalled()
  })

  it('renames a closed chat on its host and tells the saved list', async () => {
    rpc.mockResolvedValue({ name: 'Archived plan', applied: true })
    const renamed = vi.fn()
    const unsubscribe = subscribeWorkspaceSessionRenamed(renamed)
    const spies = setup(<Row paneKey={chatPaneKey('s2')} name="Saved chat" saved />)
    const input = await startRename('Saved chat')

    fireEvent.change(input, { target: { value: 'Archived plan' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    await waitFor(() => expect(renamed).toHaveBeenCalledWith('s2', 'Archived plan'))
    unsubscribe()
    expect(rpc).toHaveBeenCalledWith(expect.anything(), 'agentSession.rename', {
      sessionId: 's2',
      name: 'Archived plan'
    })
    expect(spies.setTitle).not.toHaveBeenCalled()
  })

  it('saves when the box loses focus', async () => {
    const spies = setup(<Row paneKey={chatPaneKey('s3')} name="Blur chat" />, {
      id: 'tab-3',
      sessionId: 's3'
    })
    const input = await startRename('Blur chat')

    fireEvent.change(input, { target: { value: 'Blurred name' } })
    fireEvent.blur(input)

    expect(spies.setTitle).toHaveBeenCalledWith('tab-3', 'Blurred name')
  })

  it('keeps the name when Escape cancels, or the name is empty or unchanged', async () => {
    const spies = setup(<Row paneKey={chatPaneKey('s4')} name="Kept chat" />, {
      id: 'tab-4',
      sessionId: 's4'
    })

    let input = await startRename('Kept chat')
    fireEvent.change(input, { target: { value: 'Discarded' } })
    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())

    input = await startRename('Kept chat')
    fireEvent.change(input, { target: { value: '   ' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())

    input = await startRename('Kept chat')
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())

    expect(spies.setTitle).not.toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('opens the box only on the row that was right-clicked', async () => {
    setup(
      <>
        <Row paneKey={chatPaneKey('s5')} name="First chat" />
        <Row paneKey={chatPaneKey('s6')} name="Second chat" />
      </>
    )
    await startRename('Second chat')

    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    expect(screen.getByText('First chat')).toBeTruthy()
  })

  it('offers no rename for a terminal agent row', async () => {
    setup(<Row paneKey="tab-1:pane-1" name="Terminal agent" />)
    fireEvent.contextMenu(screen.getByText('Terminal agent'))
    await screen.findByRole('menuitem', { name: 'Mark Unread' })
    expect(screen.queryByRole('menuitem', { name: 'Rename chat' })).toBeNull()
  })
})

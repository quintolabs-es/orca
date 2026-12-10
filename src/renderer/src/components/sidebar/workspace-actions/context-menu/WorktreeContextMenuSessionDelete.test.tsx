// @vitest-environment happy-dom

import type React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ConfirmationDialogContext } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppStore } from '@/store'
import { TEST_REPO } from '@/store/repos/repo.test-fixture'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import { subscribeWorkspaceSessionDeleted } from '../../workspace-card/activity/workspace-session-deletion'
import WorktreeContextMenu from './WorktreeContextMenu'

const deleteChat = vi.fn<(target: { hostId: string; sessionId: string }) => Promise<boolean>>()

vi.mock('@/lib/agent-session/chat-deletion/orca-chat-delete', () => ({
  useDeleteOrcaChat: () => deleteChat
}))

const declineConfirmation = async (): Promise<boolean> => false

beforeAll(async () => {
  await import('./WorktreeContextMenuPopup')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  deleteChat.mockReset()
  useAppStore.setState(useAppStore.getInitialState(), true)
})

function setup(
  row: React.ReactElement,
  openTab?: { id: string; sessionId: string; hostId?: string }
): {
  closeTab: ReturnType<typeof vi.fn>
  dropStatus: ReturnType<typeof vi.fn>
} {
  const worktree = makeWorktree({
    id: `${TEST_REPO.id}::/folder`,
    repoId: TEST_REPO.id,
    displayName: 'Folder Workspace'
  })
  const closeTab = vi.fn()
  const dropStatus = vi.fn()
  useAppStore.setState({
    repos: [TEST_REPO],
    worktreesByRepo: { [TEST_REPO.id]: [worktree] },
    unifiedTabsByWorktree: openTab
      ? ({
          [worktree.id]: [
            {
              id: openTab.id,
              contentType: 'agent-session',
              entityId: openTab.sessionId,
              executionHostId: openTab.hostId
            }
          ]
        } as never)
      : {},
    closeUnifiedTab: closeTab,
    dropAgentStatus: dropStatus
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
  return { closeTab, dropStatus }
}

// Why the clock jump: the menu swallows clicks that land right after it opens.
function choose(item: HTMLElement): void {
  const later = Date.now() + 10_000
  vi.spyOn(Date, 'now').mockReturnValue(later)
  fireEvent.click(item)
}

async function deleteFromRow(label: string): Promise<void> {
  fireEvent.contextMenu(screen.getByText(label))
  choose(await screen.findByRole('menuitem', { name: 'Delete chat' }))
}

describe('WorktreeContextMenu session delete', () => {
  it('deletes a live chat on its tab host, then closes the tab and its row', async () => {
    deleteChat.mockResolvedValue(true)
    const spies = setup(
      <div data-workspace-agent-row="" data-agent-pane-key={chatPaneKey('s1')}>
        Live chat
      </div>,
      { id: 'tab-1', sessionId: 's1', hostId: 'runtime:env-1' }
    )
    await deleteFromRow('Live chat')

    await waitFor(() => expect(spies.closeTab).toHaveBeenCalledWith('tab-1'))
    expect(deleteChat).toHaveBeenCalledWith({
      hostId: 'runtime:env-1',
      sessionId: 's1'
    })
    expect(spies.dropStatus).toHaveBeenCalledWith(chatPaneKey('s1'))
  })

  it('deletes a saved chat on the workspace host and tells the saved list', async () => {
    deleteChat.mockResolvedValue(true)
    const deleted = vi.fn()
    const unsubscribe = subscribeWorkspaceSessionDeleted(deleted)
    const spies = setup(
      <div
        data-workspace-agent-row=""
        data-agent-row-saved=""
        data-agent-pane-key={chatPaneKey('s2')}
      >
        Saved chat
      </div>
    )
    await deleteFromRow('Saved chat')

    await waitFor(() => expect(deleted).toHaveBeenCalledWith('s2'))
    unsubscribe()
    expect(deleteChat).toHaveBeenCalledWith({
      hostId: 'local',
      sessionId: 's2'
    })
    expect(spies.closeTab).not.toHaveBeenCalled()
  })

  it('leaves the tab open when the delete is cancelled', async () => {
    deleteChat.mockResolvedValue(false)
    const spies = setup(
      <div data-workspace-agent-row="" data-agent-pane-key={chatPaneKey('s3')}>
        Kept chat
      </div>,
      { id: 'tab-3', sessionId: 's3' }
    )
    await deleteFromRow('Kept chat')

    await waitFor(() => expect(deleteChat).toHaveBeenCalled())
    expect(spies.closeTab).not.toHaveBeenCalled()
    expect(spies.dropStatus).not.toHaveBeenCalled()
  })

  it('offers no delete for a terminal agent row', async () => {
    setup(
      <div data-workspace-agent-row="" data-agent-pane-key="tab-1:pane-1">
        Terminal agent
      </div>
    )
    fireEvent.contextMenu(screen.getByText('Terminal agent'))
    await screen.findByRole('menuitem', { name: 'Mark Unread' })
    expect(screen.queryByRole('menuitem', { name: 'Delete chat' })).toBeNull()
  })
})

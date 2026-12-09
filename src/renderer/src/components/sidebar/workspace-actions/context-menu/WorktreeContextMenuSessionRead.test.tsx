// @vitest-environment happy-dom

import type React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ConfirmationDialogContext } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppStore } from '@/store'
import { TEST_REPO } from '@/store/repos/repo.test-fixture'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import WorktreeContextMenu from './WorktreeContextMenu'

const declineConfirmation = async (): Promise<boolean> => false

beforeAll(async () => {
  await import('./WorktreeContextMenuPopup')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  useAppStore.setState(useAppStore.getInitialState(), true)
})

function setup(row: React.ReactElement): {
  unacknowledge: ReturnType<typeof vi.fn>
  acknowledge: ReturnType<typeof vi.fn>
  setWorkspaceUnread: ReturnType<typeof vi.fn>
  worktreeId: string
} {
  const worktree = makeWorktree({
    id: `${TEST_REPO.id}::/folder`,
    repoId: TEST_REPO.id,
    displayName: 'Folder Workspace'
  })
  const unacknowledge = vi.fn()
  const acknowledge = vi.fn()
  const setWorkspaceUnread = vi.fn()
  useAppStore.setState({
    repos: [TEST_REPO],
    worktreesByRepo: { [TEST_REPO.id]: [worktree] },
    unacknowledgeAgents: unacknowledge,
    acknowledgeAgents: acknowledge,
    setWorkspaceUnreadByUser: setWorkspaceUnread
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
  return { unacknowledge, acknowledge, setWorkspaceUnread, worktreeId: worktree.id }
}

// Why the clock jump: the menu swallows clicks that land right after it opens.
function choose(item: HTMLElement): void {
  const later = Date.now() + 10_000
  vi.spyOn(Date, 'now').mockReturnValue(later)
  fireEvent.click(item)
}

describe('WorktreeContextMenu session read state', () => {
  it('marks a read live session unread without touching the workspace flag', async () => {
    const spies = setup(
      <div data-workspace-agent-row="" data-agent-pane-key="tab-1:pane-1">
        Live session
      </div>
    )
    fireEvent.contextMenu(screen.getByText('Live session'))
    choose(await screen.findByRole('menuitem', { name: 'Mark Unread' }))

    expect(spies.unacknowledge).toHaveBeenCalledWith(['tab-1:pane-1'])
    expect(spies.setWorkspaceUnread).not.toHaveBeenCalled()
  })

  it('marks a saved session unread and raises the workspace flag', async () => {
    const spies = setup(
      <div data-workspace-agent-row="" data-agent-row-saved="" data-agent-pane-key="chat:s1">
        Saved session
      </div>
    )
    fireEvent.contextMenu(screen.getByText('Saved session'))
    choose(await screen.findByRole('menuitem', { name: 'Mark Unread' }))

    expect(spies.unacknowledge).toHaveBeenCalledWith(['chat:s1'])
    expect(spies.setWorkspaceUnread).toHaveBeenCalledWith(spies.worktreeId, true, 'local')
  })

  it('marks an unread session read', async () => {
    const spies = setup(
      <div
        data-workspace-agent-row=""
        data-agent-pane-key="tab-1:pane-1"
        data-agent-row-unread="true"
      >
        Unread session
      </div>
    )
    fireEvent.contextMenu(screen.getByText('Unread session'))
    choose(await screen.findByRole('menuitem', { name: 'Mark Read' }))

    expect(spies.acknowledge).toHaveBeenCalledWith(['tab-1:pane-1'], undefined, 'explicit')
    expect(spies.unacknowledge).not.toHaveBeenCalled()
  })

  it('keeps the workspace toggle when the right-click is outside a session row', async () => {
    const spies = setup(<div>No session</div>)
    fireEvent.contextMenu(screen.getByText('Folder Workspace'))
    choose(await screen.findByRole('menuitem', { name: 'Mark Unread' }))

    expect(spies.unacknowledge).not.toHaveBeenCalled()
    expect(spies.setWorkspaceUnread).toHaveBeenCalled()
  })
})

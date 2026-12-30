import { useAppStore } from '@/store'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

/** The workspace of a saved session, which is not in its workspace's live unread roll-up. */
export type SavedSessionWorkspace = { worktreeId: string; hostId: ExecutionHostId }

/** Marks one sidebar session unread; clearing its read mark brings back its done-unread state. */
export function markSessionUnread(paneKey: string, savedIn?: SavedSessionWorkspace): void {
  const state = useAppStore.getState()
  state.unacknowledgeAgents([paneKey])
  if (savedIn) {
    state.setWorkspaceUnreadByUser(savedIn.worktreeId, true, savedIn.hostId)
  }
}

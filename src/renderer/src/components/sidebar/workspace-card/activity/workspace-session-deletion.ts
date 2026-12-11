import { useCallback } from 'react'
import { useAppStore } from '@/store'
import { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import {
  chatPaneKey,
  chatPaneKeySessionId
} from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

type DeletedListener = (sessionId: string) => void

const deletedListeners = new Set<DeletedListener>()

/** Lets the workspace's saved-session list drop a session deleted from elsewhere in the sidebar. */
export function subscribeWorkspaceSessionDeleted(listener: DeletedListener): () => void {
  deletedListeners.add(listener)
  return () => {
    deletedListeners.delete(listener)
  }
}

function openChatTabs(worktreeId: string, sessionId: string) {
  return (useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []).filter(
    (tab) => tab.contentType === 'agent-session' && tab.entityId === sessionId
  )
}

export type WorkspaceSessionDeleteTarget = {
  worktreeId: string
  sessionId: string
  /** Used when no open tab names the chat's host. */
  fallbackHostId: ExecutionHostId
}

/** Deletes a workspace chat in one step: confirms, deletes on its host, then closes any open tab. */
export function useDeleteWorkspaceSession(): (
  target: WorkspaceSessionDeleteTarget
) => Promise<boolean> {
  const deleteChat = useDeleteOrcaChat()
  return useCallback(
    async ({ worktreeId, sessionId, fallbackHostId }) => {
      const hostId = openChatTabs(worktreeId, sessionId)[0]?.executionHostId ?? fallbackHostId
      if (!(await deleteChat({ hostId, sessionId }))) {
        return false
      }
      const state = useAppStore.getState()
      // Why: the host already dropped the chat, so its tab would only show a dead conversation.
      for (const tab of openChatTabs(worktreeId, sessionId)) {
        state.closeUnifiedTab(tab.id)
      }
      state.dropAgentStatus(chatPaneKey(sessionId))
      for (const listener of deletedListeners) {
        listener(sessionId)
      }
      return true
    },
    [deleteChat]
  )
}

/** Deletes the chat a sidebar row addresses; a row that is not a chat has nothing to delete. */
export function useDeleteWorkspaceChatRow(
  worktreeId: string,
  executionHostId?: ExecutionHostId
): (paneKey: string) => void {
  const deleteSession = useDeleteWorkspaceSession()
  return useCallback(
    (paneKey) => {
      const sessionId = chatPaneKeySessionId(paneKey)
      if (!sessionId) {
        return
      }
      const worktree = findWorktreeById(useAppStore.getState(), worktreeId, executionHostId)
      void deleteSession({
        worktreeId,
        sessionId,
        fallbackHostId: executionHostId ?? worktree?.hostId ?? 'local'
      })
    },
    [deleteSession, worktreeId, executionHostId]
  )
}

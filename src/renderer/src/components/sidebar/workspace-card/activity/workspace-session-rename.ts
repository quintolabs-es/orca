import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { translate } from '@/i18n/i18n'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { supportsStructuredAgentSessionRename } from '@/runtime/native-chat/host-capabilities/structured-agent-session-host-support'
import { normalizeAgentSessionConversationName } from '../../../../../../shared/agent-session/conversation-naming/agent-session-conversation-name'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

/** Addresses one sidebar session row; a store flag would rerender every row when armed and cleared. */
export const RENAME_WORKSPACE_SESSION_EVENT = 'orca-rename-workspace-session'

export type RenameWorkspaceSessionDetail = {
  worktreeId: string
  paneKey: string
}

/** Marks the inline session name editor so the workspace menu leaves its focus alone on close. */
export const WORKSPACE_SESSION_RENAME_INPUT_ATTR = 'data-workspace-session-rename-input'

/**
 * Keeps focus in a session name box that a menu item just opened: the menu's close would otherwise
 * move focus back to the sidebar and end the edit. Returns true when it kept it.
 */
export function keepWorkspaceSessionRenameFocus(event: Event): boolean {
  const active = document.activeElement
  if (!active?.closest(`[${WORKSPACE_SESSION_RENAME_INPUT_ATTR}]`)) {
    return false
  }
  event.preventDefault()
  return true
}

/** Asks the matching sidebar session row to turn its name into an edit box. */
export function requestWorkspaceSessionRename(detail: RenameWorkspaceSessionDetail): void {
  window.dispatchEvent(
    new CustomEvent<RenameWorkspaceSessionDetail>(RENAME_WORKSPACE_SESSION_EVENT, { detail })
  )
}

type RenamedListener = (sessionId: string, name: string) => void

const renamedListeners = new Set<RenamedListener>()

/** Lets the workspace's saved-session list show a closed chat's new name without reloading. */
export function subscribeWorkspaceSessionRenamed(listener: RenamedListener): () => void {
  renamedListeners.add(listener)
  return () => {
    renamedListeners.delete(listener)
  }
}

export type WorkspaceSessionRenameTarget = {
  worktreeId: string
  sessionId: string
  /** Used when no open tab names the chat's host; defaults to the workspace's host. */
  fallbackHostId?: ExecutionHostId
  name: string
}

function failed(): void {
  toast.error(translate('components.tab.bar.chatRename.failed', "Couldn't rename this chat"))
}

/**
 * Names a workspace chat on its host. An open chat goes through its tab's rename, so the tab and
 * the row change together; a closed chat has no tab, so the host is called directly.
 */
export async function renameWorkspaceSession({
  worktreeId,
  sessionId,
  fallbackHostId,
  name
}: WorkspaceSessionRenameTarget): Promise<boolean> {
  const normalized = normalizeAgentSessionConversationName(name)
  if (normalized === null) {
    return false
  }
  const state = useAppStore.getState()
  const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
    (entry) => entry.contentType === 'agent-session' && entry.entityId === sessionId
  )
  if (tab) {
    state.setTabCustomTitle(tab.id, normalized)
    return true
  }
  const target = structuredAgentSessionTargetForHost(
    fallbackHostId ?? findWorktreeById(state, worktreeId)?.hostId ?? 'local'
  )
  if (!target || !(await supportsStructuredAgentSessionRename(target).catch(() => false))) {
    failed()
    return false
  }
  try {
    const result = await callRuntimeRpc<{ name: string | null; applied: boolean }>(
      target,
      'agentSession.rename',
      { sessionId, name: normalized }
    )
    const saved = result?.name ?? normalized
    for (const listener of renamedListeners) {
      listener(sessionId, saved)
    }
    return true
  } catch (error) {
    console.warn('[workspace-session-rename] rename failed', error)
    failed()
    return false
  }
}

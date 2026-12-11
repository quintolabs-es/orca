import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useBlurSaveOnUnmount } from '@/lib/text-input/focus/use-blur-save-on-unmount'
import { chatPaneKeySessionId } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import {
  RENAME_WORKSPACE_SESSION_EVENT,
  renameWorkspaceSession,
  type RenameWorkspaceSessionDetail
} from './workspace-session-rename'

export type WorkspaceSessionRename = {
  isEditing: boolean
  value: string
  setValue: (value: string) => void
  commit: () => void
  cancel: () => void
}

/**
 * Inline rename for one sidebar session row: opens on a request addressed to this row, snapshots
 * the name once, and saves at most once. A row that is not an Orca chat, or one drawn outside a
 * sidebar workspace (no worktreeId), never opens.
 */
export function useWorkspaceSessionRename({
  worktreeId,
  paneKey,
  currentName,
  fallbackHostId
}: {
  worktreeId: string | undefined
  paneKey: string
  currentName: string
  fallbackHostId?: ExecutionHostId
}): WorkspaceSessionRename {
  const sessionId = chatPaneKeySessionId(paneKey)
  const [isEditing, setIsEditing] = useState(false)
  const [value, setValue] = useState('')
  const originalRef = useRef('')
  // Why: Enter unmounts the input and blur can still fire; resolve once so a cancel is never saved.
  const resolvedRef = useRef(true)

  const open = useEffectEvent(() => {
    resolvedRef.current = false
    // Why: snapshot once so a status update mid-edit cannot overwrite what the user types.
    originalRef.current = currentName
    setValue(currentName)
    setIsEditing(true)
  })

  useEffect(() => {
    if (!sessionId || !worktreeId) {
      return
    }
    const onRequest = (event: Event): void => {
      if (!(event instanceof CustomEvent)) {
        return
      }
      const detail: Partial<RenameWorkspaceSessionDetail> | null = event.detail
      if (detail?.worktreeId === worktreeId && detail.paneKey === paneKey) {
        open()
      }
    }
    window.addEventListener(RENAME_WORKSPACE_SESSION_EVENT, onRequest)
    return () => window.removeEventListener(RENAME_WORKSPACE_SESSION_EVENT, onRequest)
  }, [sessionId, worktreeId, paneKey])

  const commit = useCallback(() => {
    if (resolvedRef.current) {
      return
    }
    resolvedRef.current = true
    setIsEditing(false)
    const name = value.trim()
    // An empty or unchanged name keeps the chat as it was.
    if (!sessionId || !worktreeId || !name || name === originalRef.current.trim()) {
      return
    }
    void renameWorkspaceSession({ worktreeId, sessionId, fallbackHostId, name })
  }, [value, sessionId, worktreeId, fallbackHostId])

  const cancel = useCallback(() => {
    resolvedRef.current = true
    setIsEditing(false)
  }, [])

  useBlurSaveOnUnmount(() => isEditing && !resolvedRef.current, commit)

  return { isEditing, value, setValue, commit, cancel }
}

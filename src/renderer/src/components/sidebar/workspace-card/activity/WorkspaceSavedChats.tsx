import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { activateAiVaultStructuredSession } from '@/lib/agent-session/open/activate-ai-vault-structured-session'
import { useAiVaultSessionDeleteAction } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-session-delete-action'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { subscribeWorkspaceSessionDeleted } from './workspace-session-deletion'
import { SavedChatStatusDot, WorkspaceSavedChatStatus } from './WorkspaceSavedChatStatus'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { AiVaultSession } from '../../../../../../shared/ai-vault/contracts/ai-vault-types'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

export function WorkspaceSavedChats({
  worktreeId,
  executionHostId
}: {
  worktreeId: string
  executionHostId?: ExecutionHostId
}): React.JSX.Element | null {
  const t = useTranslate()
  const path = useAppStore((state) => state.getKnownWorktreeById(worktreeId, executionHostId)?.path)
  const tabs = useAppStore((state) => state.unifiedTabsByWorktree[worktreeId])
  const [sessions, setSessions] = useState<AiVaultSession[]>([])
  const generation = useRef(0)
  const deleteSession = useAiVaultSessionDeleteAction({
    refresh: async () => {},
    onDeleted: (deleted) => {
      generation.current += 1
      setSessions((current) => current.filter((row) => row.id !== deleted.id))
    }
  })

  useEffect(
    () =>
      subscribeWorkspaceSessionDeleted((sessionId) => {
        generation.current += 1
        setSessions((current) =>
          current.filter((row) => row.structuredSession?.sessionId !== sessionId)
        )
      }),
    []
  )

  useEffect(() => {
    if (!path) {
      return
    }
    let cancelled = false
    const requestGeneration = ++generation.current
    void window.api.aiVault
      .listSessions({
        scopePaths: [path],
        scopeOnly: true,
        unlimited: true,
        force: true,
        executionHostScope: executionHostId ?? 'local'
      })
      .then((result) => {
        if (!cancelled && requestGeneration === generation.current) {
          setSessions(
            result.sessions.filter(
              (session) => session.structuredSession?.workspaceId === worktreeId
            )
          )
        }
      })
      .catch((error: unknown) => console.error('Unable to load workspace chats:', error))
    return () => {
      cancelled = true
    }
  }, [path, worktreeId, executionHostId, tabs])

  const saved = sessions.filter(
    (session) =>
      !tabs?.some(
        (tab) =>
          tab.contentType === 'agent-session' &&
          tab.entityId === session.structuredSession?.sessionId
      )
  )
  if (!saved.length) {
    return null
  }
  return (
    <div className="flex flex-col gap-1 pl-4" onClick={(event) => event.stopPropagation()}>
      {saved.map((session) => {
        const sessionId = session.structuredSession?.sessionId
        const row = (status: 'working' | 'waiting' | 'done' | null): React.JSX.Element => (
          <div
            className="group flex items-center rounded hover:bg-sidebar-accent"
            // Lets the workspace menu's Mark Read/Unread act on this session.
            data-workspace-agent-row=""
            data-agent-row-saved=""
            data-agent-pane-key={sessionId ? chatPaneKey(sessionId) : undefined}
            data-agent-row-unread={status === 'done' ? 'true' : undefined}
          >
            <SavedChatStatusDot status={status} />
            <button
              type="button"
              className={cn(
                'min-w-0 flex-1 truncate px-2 py-1 text-left text-xs',
                status === 'done' && 'font-semibold text-foreground'
              )}
              onClick={() => {
                void activateAiVaultStructuredSession(session)
              }}
            >
              <span className="text-muted-foreground">{session.agent} · </span>
              {session.title}
            </button>
            <button
              type="button"
              className="p-1 text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100"
              aria-label={t('common.delete', 'Delete')}
              onClick={() => {
                void deleteSession(session)
              }}
            >
              <Trash2 className="size-3" />
            </button>
          </div>
        )
        return sessionId ? (
          <WorkspaceSavedChatStatus
            key={session.id}
            sessionId={sessionId}
            hostId={session.executionHostId}
          >
            {row}
          </WorkspaceSavedChatStatus>
        ) : (
          <div key={session.id}>{row(null)}</div>
        )
      })}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { activateAiVaultStructuredSession } from '@/lib/agent-session/open/activate-ai-vault-structured-session'
import { useAiVaultSessionDeleteAction } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-session-delete-action'
import { useTranslate } from '@/i18n/use-translate'
import { WorkspaceSavedChatStatus } from './WorkspaceSavedChatStatus'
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
      {saved.map((session) => (
        <div key={session.id} className="group flex items-center rounded hover:bg-sidebar-accent">
          {session.structuredSession ? (
            <WorkspaceSavedChatStatus
              sessionId={session.structuredSession.sessionId}
              hostId={session.executionHostId}
            />
          ) : null}
          <button
            type="button"
            className="min-w-0 flex-1 truncate px-2 py-1 text-left text-xs"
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
      ))}
    </div>
  )
}

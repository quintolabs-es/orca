import { ChevronRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import { cn } from '@/lib/class-names'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import WorktreeCardAgents from './WorktreeCardAgents'
import { WorkspaceSavedChats } from './WorkspaceSavedChats'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { createNonSecureContextUuid } from '../../../../../../shared/identifiers/non-secure-context-uuid'
import { AI_VAULT_AGENT_LABELS } from '../../../../../../shared/ai-vault/contracts/ai-vault-types'
import type { TuiAgent } from '../../../../../../shared/agent-launch/catalog/tui-agent'

function sessionsCollapseKey(worktreeId: string): string {
  return `workspace-sessions:${worktreeId}`
}

function useSessionsCollapsed(worktreeId: string): boolean {
  return useAppStore((s) => s.collapsedGroups.has(sessionsCollapseKey(worktreeId)))
}

/** Chevron beside the workspace name that shows or hides the workspace's sessions. */
export function WorkspaceSessionsToggle({ worktreeId }: { worktreeId: string }): React.JSX.Element {
  const t = useTranslate()
  const collapsed = useSessionsCollapsed(worktreeId)
  const toggle = useAppStore((s) => s.toggleCollapsedGroup)
  const label = collapsed
    ? t('components.native-chat.prompt.expand', 'Expand')
    : t('components.native-chat.prompt.collapse', 'Collapse')
  return (
    <button
      type="button"
      draggable={false}
      aria-expanded={!collapsed}
      aria-label={label}
      title={label}
      className="-ml-1 flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
      // Why: the chevron folds the sessions; it must not activate, drag or rename the workspace.
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.stopPropagation()
        }
      }}
      onClick={(event) => {
        event.stopPropagation()
        toggle(sessionsCollapseKey(worktreeId))
      }}
    >
      <ChevronRight className={cn('size-3 transition-transform', !collapsed && 'rotate-90')} />
    </button>
  )
}

export function WorkspaceChats({
  worktreeId,
  executionHostId
}: {
  worktreeId: string
  executionHostId?: ExecutionHostId
}): React.JSX.Element | null {
  const collapsed = useSessionsCollapsed(worktreeId)
  const start = (agent: TuiAgent): void => {
    launchAgentInNewTabWithOutcome({
      agent,
      worktreeId,
      requestId: createNonSecureContextUuid(),
      requestedSurface: 'chat',
      ...(executionHostId
        ? { workspaceExecutionHostId: executionHostId, selectedExecutionHostId: executionHostId }
        : {}),
      beforeSurfaceOpen: () =>
        activateAndRevealWorkspace(worktreeId, {
          ...(executionHostId ? { executionHostId } : {}),
          providesInitialSurface: true
        }) !== false,
      onStructuredHostDeclined: () => ({ opened: false })
    })
  }
  if (collapsed) {
    return null
  }
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <WorktreeCardAgents worktreeId={worktreeId} executionHostId={executionHostId} forceFull />
      <WorkspaceSavedChats worktreeId={worktreeId} executionHostId={executionHostId} />
      <div className="flex gap-1 pl-4">
        {(['claude', 'codex'] as const).map((agent) => (
          <button
            key={agent}
            type="button"
            className="rounded px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent"
            onClick={() => start(agent)}
          >
            + {AI_VAULT_AGENT_LABELS[agent]}
          </button>
        ))}
      </div>
    </div>
  )
}

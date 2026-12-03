import { useTranslate } from '@/i18n/use-translate'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import WorktreeCardAgents from './WorktreeCardAgents'
import { WorkspaceSavedChats } from './WorkspaceSavedChats'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { createNonSecureContextUuid } from '../../../../../../shared/identifiers/non-secure-context-uuid'
import { AI_VAULT_AGENT_LABELS } from '../../../../../../shared/ai-vault/contracts/ai-vault-types'
import type { TuiAgent } from '../../../../../../shared/agent-launch/catalog/tui-agent'

export function WorkspaceChats({
  worktreeId,
  executionHostId
}: {
  worktreeId: string
  executionHostId?: ExecutionHostId
}): React.JSX.Element {
  const t = useTranslate()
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
  return (
    <details open onClick={(event) => event.stopPropagation()}>
      <summary className="cursor-pointer text-xs text-muted-foreground">
        {t('auto.components.settings.ManageSessionsSection.a795a9552a', 'Sessions')}
      </summary>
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
    </details>
  )
}

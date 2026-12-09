import { useShallow } from 'zustand/react/shallow'
import { useAppStore } from '@/store'
import { DEFAULT_AGENT_ACTIVITY_DISPLAY_MODE } from '../../../../../../shared/agent-status/presentation/agent-activity-display-mode'

export function useWorktreeAgentDisplay(forceFull = false) {
  return useAppStore(
    useShallow((s) => ({
      agentActivityDisplayMode: forceFull
        ? 'full'
        : (s.agentActivityDisplayMode ?? DEFAULT_AGENT_ACTIVITY_DISPLAY_MODE),
      showAgentModels: s.showAgentModels === true,
      // Folder workspaces list sessions by name only; the reply preview line is noise there.
      hideAgentMessage: forceFull
    }))
  )
}

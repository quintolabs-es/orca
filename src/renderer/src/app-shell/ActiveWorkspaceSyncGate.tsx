import { useEditorExternalWatch } from '../hooks/useEditorExternalWatch'
import { useWebSessionTabsSync } from '../runtime/web-session-tabs-sync/use-web-session-tabs-sync'

/** Hosts services that track the active workspace, so a switch re-renders this null node instead of App. */
export function ActiveWorkspaceSyncGate(): null {
  useWebSessionTabsSync()
  useEditorExternalWatch()
  return null
}

import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import { useAppStore } from '@/store/index'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import { getStructuredAgentSessionStatusFeed } from '@/runtime/native-chat/status/structured-agent-session-status-feed'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { RuntimeClientTarget } from '../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'

export type SavedChatStatus = 'working' | 'waiting' | 'done' | null

/** Resolves a saved session's status and hands it to `children`, which draws the row. */
export function WorkspaceSavedChatStatus({
  sessionId,
  hostId,
  children
}: {
  sessionId: string
  hostId: ExecutionHostId
  children: (status: SavedChatStatus) => React.ReactNode
}): React.ReactNode {
  const target = useMemo(() => ipcOrRuntimeTargetForHostId(hostId), [hostId])
  return target ? (
    <OwnedStatus sessionId={sessionId} target={target}>
      {children}
    </OwnedStatus>
  ) : (
    children(null)
  )
}

export function SavedChatStatusDot({
  status
}: {
  status: SavedChatStatus
}): React.JSX.Element | null {
  return status ? <AgentStateDot state={status} size="sm" unread={status === 'done'} /> : null
}

function OwnedStatus({
  sessionId,
  target,
  children
}: {
  sessionId: string
  target: RuntimeClientTarget
  children: (status: SavedChatStatus) => React.ReactNode
}): React.ReactNode {
  const feed = useMemo(() => getStructuredAgentSessionStatusFeed(target), [target])
  useEffect(() => feed.activate(), [feed])
  const subscribe = useCallback(
    (listener: () => void) => feed.subscribeSession(sessionId, listener),
    [feed, sessionId]
  )
  const summary = useSyncExternalStore(
    subscribe,
    () => feed.getSnapshot().get(sessionId),
    () => undefined
  )
  const observation = useSyncExternalStore(
    subscribe,
    () => feed.getSessionObservation(sessionId),
    () => 'unverifiable' as const
  )
  const acknowledgedAt = useAppStore(
    (state) => state.acknowledgedAgentsByPaneKey[chatPaneKey(sessionId)] ?? 0
  )
  if (observation !== 'live') {
    return children(null)
  }
  const status: SavedChatStatus =
    summary?.awaitsAnswer || summary?.status === 'attention'
      ? 'waiting'
      : summary?.status === 'working' || summary?.hostExecutionPhase === 'starting'
        ? 'working'
        : summary?.status === 'idle' &&
            summary.statusStartedAt !== undefined &&
            acknowledgedAt < summary.statusStartedAt
          ? 'done'
          : null
  return children(status)
}

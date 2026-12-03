import { chatAgentsShareConversations } from '../../../../shared/agent-session/view/structured-agent-cli-conversation-adoption'
import { agentSessionProviderHandleRoot } from '../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle-encoding'
import type { AgentSessionProviderHandle } from '../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle'

const held = new Set<readonly AgentSessionProviderHandle[]>()

export function sameProviderConversation(
  left: AgentSessionProviderHandle,
  right: AgentSessionProviderHandle
): boolean {
  return (
    agentSessionProviderHandleRoot(left) === agentSessionProviderHandleRoot(right) ||
    (left.transport === right.transport &&
      left.nativeId === right.nativeId &&
      chatAgentsShareConversations(left.agent, right.agent))
  )
}

export function isProviderConversationDeleting(handle: AgentSessionProviderHandle): boolean {
  return [...held].some((handles) =>
    handles.some((other) => sameProviderConversation(handle, other))
  )
}

export function lockProviderConversations(
  handles: readonly AgentSessionProviderHandle[]
): (() => void) | null {
  if (handles.some(isProviderConversationDeleting)) {
    return null
  }
  held.add(handles)
  return () => {
    held.delete(handles)
  }
}

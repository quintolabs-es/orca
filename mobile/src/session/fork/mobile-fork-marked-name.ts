import type { Translate } from '../../i18n/mobile-i18n'
import type { AgentSessionConversationNames } from '../../../../src/shared/agent-session/conversation-naming/agent-session-conversation-names'
import type { AgentSessionConversationName } from '../../../../src/shared/agent-session/agent-session-wire'
import {
  agentSessionForkSourceSavedName,
  agentSessionShownName
} from '../../../../src/shared/agent-session/conversation-naming/agent-session-fork-name'
import type { AgentType } from '../../../../src/shared/agent-status/contracts/agent-status-types'

/** What a screen reader hears for a forked chat's title: its name, which already says "Fork - ". */
export function mobileForkAccessibleName(name: string, _t: Translate): string {
  return name
}

/** A chat's shown name from its host's naming map: an older fork's appended " fork" is dropped
 *  while it still matches its source's saved name. A fork shares its source's agent. */
export function mobileChatShownName(
  names: AgentSessionConversationNames,
  note: AgentSessionConversationName,
  agent: AgentType | null | undefined
): string | null {
  const source = note.forkedFrom ? names.get(note.forkedFrom.sessionId) : undefined
  return agentSessionShownName(
    note,
    source ? agentSessionForkSourceSavedName(source, agent) : undefined
  )
}

import {
  isAiVaultAgent,
  type AiVaultListResult
} from '../../../shared/ai-vault/contracts/ai-vault-types'
import {
  isAiVaultDeletableAgent,
  type AiVaultDeleteSessionArgs,
  type AiVaultDeleteSessionResult
} from '../../../shared/ai-vault/contracts/ai-vault-session-deletion'
import { listAiVaultSessions } from '../../ai-vault/listing/cached-session-list'
import {
  deleteHostAiVaultSession,
  removeAiVaultSessionPathPermanently
} from '../../ai-vault/deletion/host-session-delete'
import type { DeletedChatConversation } from './deleted-chats'
import {
  readProviderChatDeletePlan,
  writeProviderChatDeletePlan
} from './provider-chat-delete-plan'

const conversationKey = (conversation: DeletedChatConversation): string =>
  `${conversation.provider}\0${conversation.providerSessionId}`

type Dependencies = {
  list: () => Promise<AiVaultListResult>
  remove: (args: AiVaultDeleteSessionArgs) => Promise<AiVaultDeleteSessionResult>
  readPlan: (chatId: string) => Promise<unknown>
  writePlan: (chatId: string, targets: readonly AiVaultDeleteSessionArgs[]) => Promise<void>
}

const dependencies: Dependencies = {
  list: () => listAiVaultSessions({ unlimited: true, force: true }),
  remove: (args) =>
    deleteHostAiVaultSession(args, { removePath: removeAiVaultSessionPathPermanently }),
  readPlan: readProviderChatDeletePlan,
  writePlan: writeProviderChatDeletePlan
}

function recoverTargets(
  plan: unknown,
  conversations: readonly DeletedChatConversation[]
): AiVaultDeleteSessionArgs[] | null {
  if (!Array.isArray(plan) || plan.length !== conversations.length) {
    return null
  }
  const expected = new Set(conversations.map(conversationKey))
  const targets: AiVaultDeleteSessionArgs[] = []
  for (const value of plan) {
    if (
      !value ||
      typeof value !== 'object' ||
      !('agent' in value) ||
      typeof value.agent !== 'string' ||
      !isAiVaultAgent(value.agent) ||
      !isAiVaultDeletableAgent(value.agent) ||
      !('sessionId' in value) ||
      typeof value.sessionId !== 'string' ||
      !('filePath' in value) ||
      typeof value.filePath !== 'string' ||
      !value.filePath ||
      !expected.delete(
        conversationKey({ provider: value.agent, providerSessionId: value.sessionId })
      )
    ) {
      return null
    }
    targets.push({
      agent: value.agent,
      sessionId: value.sessionId,
      filePath: value.filePath,
      executionHostId: 'local'
    })
  }
  return expected.size === 0 ? targets : null
}

/** Refuse ambiguous or shared provider histories before deleting any files. */
export async function deleteOwnedProviderConversations(
  chatId: string,
  conversations: readonly DeletedChatConversation[],
  otherConversations: readonly DeletedChatConversation[],
  deps: Dependencies = dependencies
): Promise<boolean> {
  if (conversations.length === 0) {
    return true
  }
  const others = new Set(otherConversations.map(conversationKey))
  if (conversations.some((conversation) => others.has(conversationKey(conversation)))) {
    return false
  }
  const saved = await deps.readPlan(chatId)
  let targets = saved === null ? null : recoverTargets(saved, conversations)
  if (saved !== null && !targets) {
    return false
  }
  if (!targets) {
    const listing = await deps.list()
    targets = []
    for (const { provider, providerSessionId } of conversations) {
      if (!isAiVaultAgent(provider) || !isAiVaultDeletableAgent(provider)) {
        return false
      }
      if (listing.issues.some((issue) => issue.agent === provider && issue.kind !== 'notice')) {
        return false
      }
      const candidates = listing.sessions.filter(
        (session) => session.agent === provider && session.sessionId === providerSessionId
      )
      const paths = [...new Set(candidates.map((session) => session.filePath).filter(Boolean))]
      if (paths.length !== 1) {
        return false
      }
      targets.push({
        agent: provider,
        sessionId: providerSessionId,
        filePath: paths[0],
        executionHostId: 'local'
      })
    }
    await deps.writePlan(chatId, targets)
  }
  for (const target of targets) {
    if ((await deps.remove(target)).outcome !== 'deleted') {
      return false
    }
  }
  return true
}

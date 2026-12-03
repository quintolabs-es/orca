import { expect, it } from 'vitest'
import type {
  AiVaultListResult,
  AiVaultSession
} from '../../../shared/ai-vault/contracts/ai-vault-types'
import { deleteOwnedProviderConversations } from './delete-owned-provider-conversations'

const noPlan = { readPlan: async () => null, writePlan: async () => {} }

const conversation = { provider: 'claude', providerSessionId: 'session-one' }
const session = (sessionId: string, filePath: string): AiVaultSession => ({
  id: sessionId,
  executionHostId: 'local',
  agent: 'claude',
  sessionId,
  filePath,
  title: sessionId,
  cwd: null,
  branch: null,
  model: null,
  codexHome: null,
  createdAt: null,
  updatedAt: null,
  modifiedAt: '',
  messageCount: 0,
  totalTokens: 0,
  previewMessages: [],
  queuedMessageCount: 0,
  subagentTranscriptCount: 0,
  resumeCommand: '',
  subagent: null
})
const listing = (paths: string[]): AiVaultListResult => ({
  sessions: paths.map((filePath) => session('session-one', filePath)),
  issues: [],
  scannedAt: '2026-01-01T00:00:00Z'
})

it('refuses shared provider history before scanning or deleting', async () => {
  const removed: string[] = []
  const result = await deleteOwnedProviderConversations(
    'chat-one',
    [conversation],
    [conversation],
    {
      ...noPlan,
      list: async () => {
        throw new Error('must not scan')
      },
      remove: async (target) => {
        removed.push(target.filePath)
        return { outcome: 'deleted' }
      }
    }
  )
  expect(result).toBe(false)
  expect(removed).toEqual([])
})

it('refuses ambiguous provider history without removing either transcript', async () => {
  const removed: string[] = []
  const result = await deleteOwnedProviderConversations('chat-one', [conversation], [], {
    ...noPlan,
    list: async () => listing(['/one/session.jsonl', '/two/session.jsonl']),
    remove: async (target) => {
      removed.push(target.filePath)
      return { outcome: 'deleted' }
    }
  })
  expect(result).toBe(false)
  expect(removed).toEqual([])
})

it('removes the uniquely matched provider transcript', async () => {
  const removed: string[] = []
  const result = await deleteOwnedProviderConversations('chat-one', [conversation], [], {
    ...noPlan,
    list: async () => listing(['/one/session.jsonl']),
    remove: async (target) => {
      removed.push(target.filePath)
      return { outcome: 'deleted' }
    }
  })
  expect(result).toBe(true)
  expect(removed).toEqual(['/one/session.jsonl'])
})

it('validates every provider conversation before removing any transcript', async () => {
  const removed: string[] = []
  const result = await deleteOwnedProviderConversations(
    'chat-one',
    [conversation, { provider: 'claude', providerSessionId: 'missing' }],
    [],
    {
      ...noPlan,
      list: async () => listing(['/one/session.jsonl']),
      remove: async (target) => {
        removed.push(target.filePath)
        return { outcome: 'deleted' }
      }
    }
  )
  expect(result).toBe(false)
  expect(removed).toEqual([])
})

it('retries a partially completed deletion using its durable plan', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { readProviderChatDeletePlan, writeProviderChatDeletePlan } =
    await import('./provider-chat-delete-plan')
  const previous = process.env.ORCA_USER_DATA_PATH
  const directory = await mkdtemp(join(tmpdir(), 'orca-chat-delete-test-'))
  process.env.ORCA_USER_DATA_PATH = directory
  try {
    const conversations = [conversation, { provider: 'claude', providerSessionId: 'session-two' }]
    const sessions = [
      session('session-one', '/one/session.jsonl'),
      session('session-two', '/two/session.jsonl')
    ]
    let failing = true
    let scans = 0
    const attempts: string[] = []
    const deps = {
      readPlan: readProviderChatDeletePlan,
      writePlan: writeProviderChatDeletePlan,
      list: async () => {
        scans += 1
        return { sessions, issues: [], scannedAt: '' }
      },
      remove: async (target: { filePath: string }) => {
        attempts.push(target.filePath)
        if (target.filePath === '/two/session.jsonl' && failing) {
          return {
            outcome: 'failed' as const,
            agent: 'claude' as const,
            error: 'temporary failure'
          }
        }
        return { outcome: 'deleted' as const }
      }
    }
    expect(await deleteOwnedProviderConversations('chat-retry', conversations, [], deps)).toBe(
      false
    )
    failing = false
    expect(await deleteOwnedProviderConversations('chat-retry', conversations, [], deps)).toBe(true)
    expect(scans).toBe(1)
    expect(attempts).toEqual([
      '/one/session.jsonl',
      '/two/session.jsonl',
      '/one/session.jsonl',
      '/two/session.jsonl'
    ])
  } finally {
    if (previous === undefined) {
      delete process.env.ORCA_USER_DATA_PATH
    } else {
      process.env.ORCA_USER_DATA_PATH = previous
    }
    await rm(directory, { recursive: true, force: true })
  }
})

import { expect, it } from 'vitest'
import { claudeProviderHandle } from '../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle-encoding'
import { isProviderConversationDeleting, lockProviderConversations } from './provider-deletion-lock'
import {
  assertAdoptedConversationUnowned,
  type AgentSessionReserveRequest
} from './agent-session-reservation-admission'
import type { AgentSessionStoreState } from '../records/agent-session-store-state'

it('prevents a second deletion of the same provider conversation until release', () => {
  const first = claudeProviderHandle('session-one', null)
  const same = claudeProviderHandle('session-one', 'a-leaf')
  const fork = claudeProviderHandle('session-two', null)
  const release = lockProviderConversations([first])
  expect(release).not.toBeNull()
  try {
    expect(isProviderConversationDeleting(same)).toBe(true)
    expect(lockProviderConversations([same])).toBeNull()
    expect(isProviderConversationDeleting(fork)).toBe(false)
  } finally {
    release?.()
  }
  expect(isProviderConversationDeleting(same)).toBe(false)
})

it('prevents a concurrent adoption until deletion releases the provider conversation', () => {
  const handle = claudeProviderHandle('session-one', null)
  const state: AgentSessionStoreState = {
    records: new Map(),
    operations: new Map(),
    retiredClaimKeys: [],
    unreadableRecords: new Map(),
    sessionTabs: null
  }
  const request: AgentSessionReserveRequest = {
    sessionId: 'new-session',
    location: {
      executionHostId: 'local',
      wslDistro: null,
      workspaceId: 'workspace',
      workspaceKind: 'folder'
    },
    provider: 'claude',
    accountHome: { variable: 'CLAUDE_CONFIG_DIR', path: '/tmp/claude' },
    expectedFence: null,
    spawnToken: 'spawn',
    claimKeyId: 'key',
    handoffOperationId: null,
    probe: { outcome: 'indeterminate', reason: 'not running' },
    operation: { callerKey: 'client', operationId: 'operation', fingerprint: 'fingerprint' },
    now: 1,
    adoptedHandleLink: {
      linkId: 'link',
      handle,
      origin: 'created',
      mintedAtFence: 1,
      observedAt: 1
    }
  }
  const release = lockProviderConversations([handle])
  expect(release).not.toBeNull()
  try {
    expect(() => assertAdoptedConversationUnowned(state, request)).toThrow()
  } finally {
    release?.()
  }
  expect(() => assertAdoptedConversationUnowned(state, request)).not.toThrow()
})

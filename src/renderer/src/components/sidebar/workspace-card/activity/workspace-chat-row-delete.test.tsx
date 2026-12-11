// @vitest-environment happy-dom

import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import { useDeleteWorkspaceChatRow } from './workspace-session-deletion'

const deleteChat = vi.fn<(target: { hostId: string; sessionId: string }) => Promise<boolean>>()

vi.mock('@/lib/agent-session/chat-deletion/orca-chat-delete', () => ({
  useDeleteOrcaChat: () => deleteChat
}))

afterEach(() => {
  cleanup()
  deleteChat.mockReset()
  useAppStore.setState(useAppStore.getInitialState(), true)
})

function setup(executionHostId?: string): {
  deleteRow: (paneKey: string) => void
  closeTab: ReturnType<typeof vi.fn>
  dropStatus: ReturnType<typeof vi.fn>
} {
  const closeTab = vi.fn()
  const dropStatus = vi.fn()
  useAppStore.setState({
    unifiedTabsByWorktree: {
      wt: [{ id: 'tab-1', contentType: 'agent-session', entityId: 's1' }]
    } as never,
    closeUnifiedTab: closeTab,
    dropAgentStatus: dropStatus
  })
  const { result } = renderHook(() => useDeleteWorkspaceChatRow('wt', executionHostId as never))
  return { deleteRow: result.current, closeTab, dropStatus }
}

describe('useDeleteWorkspaceChatRow', () => {
  it('deletes the chat a row shows, then closes its tab and row', async () => {
    deleteChat.mockResolvedValue(true)
    const spies = setup('runtime:env-1')
    spies.deleteRow(chatPaneKey('s1'))

    await waitFor(() => expect(spies.closeTab).toHaveBeenCalledWith('tab-1'))
    expect(deleteChat).toHaveBeenCalledWith({ hostId: 'runtime:env-1', sessionId: 's1' })
    expect(spies.dropStatus).toHaveBeenCalledWith(chatPaneKey('s1'))
  })

  it('keeps the chat when the delete is cancelled', async () => {
    deleteChat.mockResolvedValue(false)
    const spies = setup()
    spies.deleteRow(chatPaneKey('s1'))

    await waitFor(() =>
      expect(deleteChat).toHaveBeenCalledWith({ hostId: 'local', sessionId: 's1' })
    )
    expect(spies.closeTab).not.toHaveBeenCalled()
    expect(spies.dropStatus).not.toHaveBeenCalled()
  })

  it('does nothing for a terminal agent row', () => {
    const spies = setup()
    spies.deleteRow('tab-1:pane-1')

    expect(deleteChat).not.toHaveBeenCalled()
    expect(spies.dropStatus).not.toHaveBeenCalled()
  })
})

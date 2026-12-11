// @vitest-environment happy-dom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DashboardAgentRowTrailingControls } from './DashboardAgentRowTrailingControls'

afterEach(cleanup)

function renderControls(props: { hideDismiss?: boolean; dismissLabel?: string }) {
  const onDismiss = vi.fn()
  render(
    <DashboardAgentRowTrailingControls
      paneKey="pane-1"
      relativeTimestamp="2m"
      expanded={false}
      hideExpand
      onDismiss={onDismiss}
      onToggleExpanded={vi.fn()}
      {...props}
    />
  )
  return onDismiss
}

describe('DashboardAgentRowTrailingControls dismiss control', () => {
  it('uses the caller label and passes the pane key', () => {
    const onDismiss = renderControls({ dismissLabel: 'Delete chat' })
    const button = screen.getByRole('button', { name: 'Delete chat' })
    expect(button.getAttribute('title')).toBe('Delete chat')
    fireEvent.click(button)
    expect(onDismiss).toHaveBeenCalledWith('pane-1')
  })

  it('keeps the Dismiss label by default', () => {
    renderControls({})
    expect(screen.getByRole('button', { name: 'Dismiss agent' })).toBeTruthy()
  })

  it('shows only the timestamp when hidden', () => {
    renderControls({ hideDismiss: true, dismissLabel: 'Delete chat' })
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('2m')).toBeTruthy()
  })
})

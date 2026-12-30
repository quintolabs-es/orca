import { Bell, BellOff } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { ContextMenuSessionRow } from './worktree-context-menu-policy'
import { markSessionUnread } from '../../workspace-card/activity/session-mark-unread'

/** Marks the right-clicked session read or unread instead of the whole workspace. */
export function SessionReadMenuItem({
  worktree,
  session,
  disabled
}: {
  worktree: Worktree
  session: ContextMenuSessionRow
  disabled: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const onSelect = (): void => {
    const hostId = worktree.hostId ?? 'local'
    if (!session.unread) {
      markSessionUnread(
        session.paneKey,
        session.saved ? { worktreeId: worktree.id, hostId } : undefined
      )
      return
    }
    const state = useAppStore.getState()
    state.acknowledgeAgents([session.paneKey], undefined, 'explicit')
    // Why: a live session's unread already bolds the workspace; a saved one is not in that roll-up.
    if (session.saved) {
      state.setWorkspaceUnreadByUser(worktree.id, false, hostId)
    }
  }
  return (
    <DropdownMenuItem onSelect={onSelect} disabled={disabled}>
      {session.unread ? <BellOff className="size-3.5" /> : <Bell className="size-3.5" />}
      {session.unread
        ? t('auto.components.sidebar.WorktreeContextMenu.8dacff1fe0', 'Mark Read')
        : t('auto.components.sidebar.WorktreeContextMenu.f50603c6b2', 'Mark Unread')}
    </DropdownMenuItem>
  )
}

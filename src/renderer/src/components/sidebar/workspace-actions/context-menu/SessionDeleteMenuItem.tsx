import { Trash2 } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useDeleteWorkspaceSession } from '../../workspace-card/activity/workspace-session-deletion'
import { chatPaneKeySessionId } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { ContextMenuSessionRow } from './worktree-context-menu-policy'

/** Deletes the right-clicked chat, closing its tab first if it is open. */
export function SessionDeleteMenuItem({
  worktree,
  session,
  disabled
}: {
  worktree: Worktree
  session: ContextMenuSessionRow
  disabled: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const deleteSession = useDeleteWorkspaceSession()
  // Only Orca chats can be deleted here; a terminal agent's pane key names no chat.
  const sessionId = chatPaneKeySessionId(session.paneKey)
  if (!sessionId) {
    return null
  }
  return (
    <DropdownMenuItem
      variant="destructive"
      disabled={disabled}
      onSelect={() => {
        void deleteSession({
          worktreeId: worktree.id,
          sessionId,
          fallbackHostId: worktree.hostId ?? 'local'
        })
      }}
    >
      <Trash2 className="size-3.5" />
      {t('bots.chats.delete', 'Delete chat')}
    </DropdownMenuItem>
  )
}

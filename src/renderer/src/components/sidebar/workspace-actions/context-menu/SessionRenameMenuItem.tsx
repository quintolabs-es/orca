import { Pencil } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { requestWorkspaceSessionRename } from '../../workspace-card/activity/workspace-session-rename'
import { chatPaneKeySessionId } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { ContextMenuSessionRow } from './worktree-context-menu-policy'

/** Turns the right-clicked chat's name into an edit box on its sidebar row. */
export function SessionRenameMenuItem({
  worktree,
  session,
  disabled
}: {
  worktree: Worktree
  session: ContextMenuSessionRow
  disabled: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  // Only Orca chats have a name to change; a terminal agent's pane key names no chat.
  if (!chatPaneKeySessionId(session.paneKey)) {
    return null
  }
  return (
    <DropdownMenuItem
      disabled={disabled}
      onSelect={() =>
        requestWorkspaceSessionRename({ worktreeId: worktree.id, paneKey: session.paneKey })
      }
    >
      <Pencil className="size-3.5" />
      {t('workspace.sessionRename.menuItem', 'Rename chat')}
    </DropdownMenuItem>
  )
}

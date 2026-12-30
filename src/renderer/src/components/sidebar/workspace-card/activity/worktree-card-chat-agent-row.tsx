import type React from 'react'
import DashboardAgentRow from '@/components/dashboard/DashboardAgentRow'
import { useTranslate } from '@/i18n/use-translate'
import { chatPaneKeySessionId } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { BranchContext } from './worktree-agent-branch-context'
import { markSessionUnread } from './session-mark-unread'

type Props = Omit<React.ComponentProps<typeof DashboardAgentRow>, 'onDismiss'> & {
  context: BranchContext
}

/** A session's full sidebar row; its X deletes the chat, and a row that is not a chat has none. */
export function WorktreeCardChatAgentRow({ context, ...row }: Props): React.JSX.Element {
  const t = useTranslate()
  return (
    <DashboardAgentRow
      {...row}
      onDismiss={context.onDeleteChat}
      hideDismiss={chatPaneKeySessionId(row.agent.paneKey) === null}
      dismissLabel={t('bots.chats.delete', 'Delete chat')}
      onMarkUnread={markSessionUnread}
      stateDotSize="sm"
      hideExpand
      hideLineageConnectors
      hideMessage={context.hideAgentMessage}
      renameWorktreeId={context.worktreeId}
    />
  )
}

import { useMemo } from 'react'
import { FolderPlus } from 'lucide-react'
import { useAppStore } from '../../../store/index'
import { useShortcutKeyDetails } from '@/lib/keyboard/useShortcutLabel'
import { useTranslate } from '@/i18n/use-translate'
import {
  LANDING_ACTION_BUTTON_CLASS,
  LandingBrand,
  LandingShortcutList,
  type LandingShortcutItem
} from './landing-layout'

export default function Landing(): React.JSX.Element {
  const t = useTranslate()
  const hasWorkspaces = useAppStore((state) => state.repos.length > 0)
  const openModal = useAppStore((state) => state.openModal)
  const createLabel = t('auto.components.sidebar.SidebarHeader.92154beb7e', 'New workspace')
  const moveUpLabel = t('auto.components.Landing.moveUpWorkspace', 'Move up workspace')
  const moveDownLabel = t('auto.components.Landing.moveDownWorkspace', 'Move down workspace')
  const createShortcut = useShortcutKeyDetails('workspace.create')
  const previousShortcut = useShortcutKeyDetails('worktree.navigateUp')
  const nextShortcut = useShortcutKeyDetails('worktree.navigateDown')
  const shortcuts = useMemo<LandingShortcutItem[]>(
    () => [
      { id: 'create', shortcut: createShortcut, action: createLabel },
      { id: 'up', shortcut: previousShortcut, action: moveUpLabel },
      { id: 'down', shortcut: nextShortcut, action: moveDownLabel }
    ],
    [createLabel, moveUpLabel, moveDownLabel, createShortcut, previousShortcut, nextShortcut]
  )

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background">
      <div className="w-full max-w-lg px-6">
        <div className="flex flex-col items-center gap-4 py-8">
          <LandingBrand />
          <p className="text-center text-sm text-muted-foreground">
            {hasWorkspaces
              ? t(
                  'auto.components.Landing.9c00bd4adf',
                  'Select a workspace from the sidebar to begin.'
                )
              : t('auto.components.sidebar.WorktreeList.b7acbf038b', 'No workspaces found')}
          </p>
          <button
            className={LANDING_ACTION_BUTTON_CLASS}
            onClick={() => openModal('new-workspace-composer')}
          >
            <FolderPlus className="size-3.5" />
            {createLabel}
          </button>
          <LandingShortcutList shortcuts={shortcuts} />
        </div>
      </div>
    </div>
  )
}

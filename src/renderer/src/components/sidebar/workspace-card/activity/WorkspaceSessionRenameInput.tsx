import { useCallback, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { WorkspaceSessionRename } from './use-workspace-session-rename'
import { WORKSPACE_SESSION_RENAME_INPUT_ATTR } from './workspace-session-rename'

function stop(event: React.SyntheticEvent): void {
  event.stopPropagation()
}

/** The edit box that replaces a sidebar session's name while it is being renamed. */
export function WorkspaceSessionRenameInput({
  rename,
  name,
  className
}: {
  rename: WorkspaceSessionRename
  name: string
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const focusFrameRef = useRef<number | null>(null)
  const setInput = useCallback((input: HTMLInputElement | null) => {
    if (focusFrameRef.current !== null) {
      cancelAnimationFrame(focusFrameRef.current)
      focusFrameRef.current = null
    }
    if (!input) {
      return
    }
    // Why: wait for the menu to close, then select the whole name so typing replaces it.
    focusFrameRef.current = requestAnimationFrame(() => {
      focusFrameRef.current = null
      input.focus()
      input.select()
    })
  }, [])
  useEffect(
    () => () => {
      if (focusFrameRef.current !== null) {
        cancelAnimationFrame(focusFrameRef.current)
      }
    },
    []
  )
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    // Why: sidebar keyboard navigation must not act on keys typed into the name.
    event.stopPropagation()
    if (event.key !== 'Enter' && event.key !== 'Escape') {
      return
    }
    event.preventDefault()
    // Why: the input unmounts next; hand focus back to the sidebar instead of the page body.
    const sidebar = event.currentTarget.closest('[data-worktree-sidebar]')
    if (sidebar instanceof HTMLElement) {
      sidebar.focus({ preventScroll: true })
    }
    if (event.key === 'Enter') {
      rename.commit()
    } else {
      rename.cancel()
    }
  }
  return (
    <Input
      ref={setInput}
      density="compact"
      {...{ [WORKSPACE_SESSION_RENAME_INPUT_ATTR]: '' }}
      value={rename.value}
      aria-label={t('workspace.sessionRename.inputLabel', 'Rename chat {{name}}', { name })}
      onChange={(event) => rename.setValue(event.target.value)}
      onBlur={rename.commit}
      onKeyDown={onKeyDown}
      // Why: clicks and drags inside the box must not open the chat, drag the card or reopen the menu.
      onPointerDown={stop}
      onMouseDown={stop}
      onClick={stop}
      onDoubleClick={stop}
      onAuxClick={stop}
      onContextMenu={stop}
      draggable={false}
      onDragStart={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
      className={cn('h-5 min-w-0 flex-1', className)}
      spellCheck={false}
    />
  )
}

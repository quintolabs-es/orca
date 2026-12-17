import type { Translate } from '@/i18n/use-translate'

/** A forked chat's name as plain text. Forks are saved as "Fork - <source>", so nothing is added. */
export function forkMarkedNameText(_t: Translate, name: string): string {
  return name
}

/** A fork tab's hover-card line naming its source;
 *  `source` is undefined when the host has said nothing of that chat. */
export function forkSourceTooltipText(
  t: Translate,
  source: { name: string | null; forked: boolean } | undefined,
  unnamedLabel: string
): string {
  if (!source) {
    return t('components.native-chat.fork.unknownSourceTooltip', 'Fork of another chat')
  }
  return t('components.native-chat.fork.sourceTooltip', 'Fork of {{name}}', {
    name: source.name ?? unnamedLabel,
    interpolation: { escapeValue: false }
  })
}

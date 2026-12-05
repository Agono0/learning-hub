/**
 * Hotkey cheat sheet as Markdown, grouped like the palette. Used by the
 * settings "Copy as Markdown" button so people can paste their keymap into a
 * note (and so a printed reference never drifts from the real bindings).
 */
import { COMMAND_GROUP_ORDER, commandGroupKey } from './catalog'
import { formatHotkey, type HotkeyPlatform } from './hotkeys'
import type { CommandDefinition } from './registry'

/** Escape the characters that would break a Markdown table cell. */
export function escapeCell(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

/**
 * Build the sheet. `title(def)` and `heading(key)` resolve i18n; only commands
 * with a hotkey are listed, and empty groups are skipped.
 */
export function cheatSheetMarkdown(
  defs: readonly CommandDefinition[],
  keymap: ReadonlyMap<string, string>,
  title: (def: CommandDefinition) => string,
  heading: (groupKey: string) => string,
  platform: HotkeyPlatform,
  sheetTitle: string,
): string {
  const lines: string[] = [`# ${escapeCell(sheetTitle)}`, '']
  for (const group of COMMAND_GROUP_ORDER) {
    const rows = defs.filter((d) => d.group === group && keymap.has(d.id))
    if (rows.length === 0) continue
    lines.push(
      `## ${escapeCell(heading(commandGroupKey(group)))}`,
      '',
      '| Command | Hotkey |',
      '| --- | --- |',
    )
    for (const d of rows)
      lines.push(`| ${escapeCell(title(d))} | \`${formatHotkey(keymap.get(d.id)!, platform)}\` |`)
    lines.push('')
  }
  return lines.join('\n').trimEnd() + '\n'
}

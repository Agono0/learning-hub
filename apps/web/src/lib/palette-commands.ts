/**
 * Palette command rows (pure): filter registry commands for a query, group
 * them in the display order, and attach hotkey hints.
 *
 * `>` at the start of the query switches the palette to commands-only mode
 * (like VS Code); the prefix is stripped before matching.
 */
import { COMMAND_GROUP_ORDER, commandGroupKey } from '@learning-hub/core/commands/catalog'
import { fuzzyMatch } from '@learning-hub/core/commands/fuzzy'
import { formatHotkey, type HotkeyPlatform } from '@learning-hub/core/commands/hotkeys'
import type { type CommandDefinition } from '@learning-hub/core/commands/registry'

export interface PaletteCommandRow {
  def: CommandDefinition
  title: string
  /** Display hotkey ("⌘O"), or null. */
  hotkey: string | null
  score: number
  /** Match indices into `title`. */
  indices: number[]
}

export interface PaletteCommandGroup {
  group: CommandDefinition['group']
  headingKey: string
  rows: PaletteCommandRow[]
}

/** Split off the commands-only prefix. */
export function parsePaletteQuery(raw: string): { commandsOnly: boolean; query: string } {
  const trimmed = raw.trimStart()
  if (trimmed.startsWith('>')) return { commandsOnly: true, query: trimmed.slice(1).trim() }
  return { commandsOnly: false, query: raw.trim() }
}

/**
 * Build grouped command rows. With an empty query every available command is
 * listed in catalog order; with a query rows are matched on the title first,
 * then keywords (with a small penalty), and sorted by score inside each group.
 * Groups are ordered by their best row so the strongest hit is on top.
 * `hidden` commands only appear when their title is matched exactly by typing.
 */
export function buildCommandGroups(
  available: readonly CommandDefinition[],
  keymap: ReadonlyMap<string, string>,
  query: string,
  title: (def: CommandDefinition) => string,
  platform: HotkeyPlatform,
  bonus: (id: string) => number = () => 0,
): PaletteCommandGroup[] {
  const rows: PaletteCommandRow[] = []
  for (const def of available) {
    if (def.hidden && query === '') continue
    const text = title(def)
    let score = 0
    let indices: number[] = []
    if (query !== '') {
      const t = fuzzyMatch(query, text)
      let best = t ? { score: t.score, indices: t.indices } : null
      for (const kw of def.keywords ?? []) {
        const k = fuzzyMatch(query, kw)
        if (k && (!best || k.score - 6 > best.score)) best = { score: k.score - 6, indices: [] }
      }
      if (!best) continue
      score = best.score + bonus(def.id)
      indices = best.indices
    }
    const key = keymap.get(def.id)
    rows.push({
      def,
      title: text,
      hotkey: key ? formatHotkey(key, platform) : null,
      score,
      indices,
    })
  }
  const byGroup = new Map<CommandDefinition['group'], PaletteCommandRow[]>()
  for (const r of rows) byGroup.set(r.def.group, [...(byGroup.get(r.def.group) ?? []), r])
  const groups: PaletteCommandGroup[] = []
  for (const group of COMMAND_GROUP_ORDER) {
    const list = byGroup.get(group)
    if (!list) continue
    if (query !== '') list.sort((a, b) => b.score - a.score)
    groups.push({ group, headingKey: commandGroupKey(group), rows: list })
  }
  if (query !== '') groups.sort((a, b) => b.rows[0]!.score - a.rows[0]!.score)
  return groups
}

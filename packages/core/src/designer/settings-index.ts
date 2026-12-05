/**
 * Finding a setting across the widgets of a layout (DSG-604).
 *
 * Every field of every widget contributes an entry with its label, its section and its widget's
 * title, in both languages. A query matches any of those, ranked exact first, then a prefix, then
 * anywhere in the name; ties keep the layout order so a jump is predictable. Arabic is normalized
 * the same way the entity picker does it, so a plain typed query finds an alef or a taa marbuta
 * written another way. When nothing matches, the closest label comes back as a suggestion. The
 * index never changes a setting and never opens a panel by itself.
 */
import { normalizeArabic } from './entity-picker'

export interface SettingEntry {
  widgetId: string
  /** The widget's title, for the result row and for matching. */
  widgetTitle: string
  widgetTitleAr?: string
  fieldKey: string
  label: string
  labelAr?: string
  section?: string
  sectionAr?: string
  /** An advanced field is still findable; the jump opens its group. */
  advanced?: boolean
}

export interface SettingMatch {
  entry: SettingEntry
  /** 3 for an exact name, 2 for a prefix, 1 for anywhere inside. */
  score: number
  /** Where the query was found, so the row can say it. */
  matched: 'label' | 'section' | 'widget'
}

const EXACT = 3
const PREFIX = 2
const INSIDE = 1

function scoreOf(text: string | undefined, needle: string): number {
  if (!text) return 0
  const hay = normalizeArabic(text)
  if (hay === needle) return EXACT
  if (hay.startsWith(needle)) return PREFIX
  if (hay.includes(needle)) return INSIDE
  return 0
}

/** Rule 1: labels, section names and widget titles, in both languages. */
export function searchSettings(
  entries: readonly SettingEntry[],
  query: string,
  options: { limit?: number } = {},
): SettingMatch[] {
  const needle = normalizeArabic(query)
  if (needle.length === 0) return []
  const found: SettingMatch[] = []
  for (const entry of entries) {
    const label = Math.max(scoreOf(entry.label, needle), scoreOf(entry.labelAr, needle))
    const section = Math.max(scoreOf(entry.section, needle), scoreOf(entry.sectionAr, needle))
    const widget = Math.max(
      scoreOf(entry.widgetTitle, needle),
      scoreOf(entry.widgetTitleAr, needle),
    )
    const best = Math.max(label, section, widget)
    if (best === 0) continue
    const matched = best === label ? 'label' : best === section ? 'section' : 'widget'
    found.push({ entry, score: best, matched })
  }
  found.sort((a, b) => b.score - a.score)
  return options.limit === undefined ? found : found.slice(0, options.limit)
}

/** Results grouped by widget, in the order the widgets first appear (rule 2). */
export function groupMatches(matches: readonly SettingMatch[]): {
  widgetId: string
  widgetTitle: string
  matches: SettingMatch[]
}[] {
  const groups: { widgetId: string; widgetTitle: string; matches: SettingMatch[] }[] = []
  for (const match of matches) {
    const group = groups.find((candidate) => candidate.widgetId === match.entry.widgetId)
    if (group) group.matches.push(match)
    else
      groups.push({
        widgetId: match.entry.widgetId,
        widgetTitle: match.entry.widgetTitle,
        matches: [match],
      })
  }
  return groups
}

function distance(a: string, b: string): number {
  const rows = a.length + 1
  const cols = b.length + 1
  let previous = Array.from({ length: cols }, (_, index) => index)
  for (let row = 1; row < rows; row += 1) {
    const current = [row]
    for (let col = 1; col < cols; col += 1) {
      const cost = a[row - 1] === b[col - 1] ? 0 : 1
      current[col] = Math.min(current[col - 1] + 1, previous[col] + 1, previous[col - 1] + cost)
    }
    previous = current
  }
  return previous[cols - 1]
}

/** Rule 4: nothing matched, so offer the closest label the person may have meant. */
export function suggestLabel(
  entries: readonly SettingEntry[],
  query: string,
): { entry: SettingEntry; label: string } | null {
  const needle = normalizeArabic(query)
  if (needle.length === 0) return null
  let best: { entry: SettingEntry; label: string; score: number } | null = null
  for (const entry of entries) {
    for (const label of [entry.label, entry.labelAr]) {
      if (!label) continue
      const score = distance(needle, normalizeArabic(label))
      const allowed = Math.max(2, Math.floor(normalizeArabic(label).length / 3))
      if (score > allowed) continue
      if (!best || score < best.score) best = { entry, label, score }
    }
  }
  return best ? { entry: best.entry, label: best.label } : null
}

/** Rule 5: a read-only layout never opens a panel, so the jump only says where it is. */
export function canJump(readOnly: boolean): boolean {
  return !readOnly
}

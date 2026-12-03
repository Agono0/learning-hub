/**
 * Search within the outline (spec 18/48 OTL-003).
 *
 * A live filter over the outline's titles, with the matching characters marked so the pane can show why a row
 * is there. Arabic is folded the way a reader types it: no diacritics, no tatweel, and the letter forms that
 * vary written one way. Folding changes the length of the string, so the ranges are mapped back to the original
 * title before they are returned; a highlight that lands on the wrong characters is worse than none.
 */
import type { OutlineEntry } from './build'

const DIACRITICS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/

/** Fold one character, or return null when it disappears (a diacritic or a tatweel). */
function foldChar(char: string): string | null {
  if (DIACRITICS.test(char)) return null
  if (char === '\u0622' || char === '\u0623' || char === '\u0625') return '\u0627'
  if (char === '\u0649') return '\u064a'
  if (char === '\u0629') return '\u0647'
  return char.toLowerCase()
}

/** The folded string plus, for each folded character, the index it came from in the original. */
export function foldWithMap(value: string): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  for (let i = 0; i < value.length; i += 1) {
    const char = value[i]
    if (char === undefined) continue
    const next = foldChar(char)
    if (next === null) continue
    folded += next
    map.push(i)
  }
  return { folded, map }
}

export interface Range {
  start: number
  end: number
}

export interface OutlineMatch {
  entry: OutlineEntry
  /** The matched stretches, in the entry's own title. */
  ranges: Range[]
}

export interface FilterResult {
  matches: OutlineMatch[]
  count: number
}

/** Filter the outline by a query, live: an empty query shows everything and marks nothing. */
export function filterOutline(entries: readonly OutlineEntry[], query: string): FilterResult {
  const needle = foldWithMap(query.trim()).folded
  if (needle === '')
    return { matches: entries.map((entry) => ({ entry, ranges: [] })), count: entries.length }
  const matches: OutlineMatch[] = []
  for (const entry of entries) {
    const { folded, map } = foldWithMap(entry.title)
    const ranges: Range[] = []
    let at = folded.indexOf(needle)
    while (at !== -1) {
      const start = map[at]
      const lastIndex = map[at + needle.length - 1]
      if (start !== undefined && lastIndex !== undefined) ranges.push({ start, end: lastIndex + 1 })
      at = folded.indexOf(needle, at + needle.length)
    }
    if (ranges.length > 0) matches.push({ entry, ranges })
  }
  return { matches, count: matches.length }
}

/** The count line under the field, or null when there is nothing to count. */
export function countLabel(count: number, query: string): { key: string; count: number } | null {
  if (query.trim() === '') return null
  return { key: 'l6.outline.searchCount', count }
}

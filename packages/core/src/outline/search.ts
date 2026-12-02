/**
 * OTL-003: filter the outline by text. Matching folds Arabic the way the rest of
 * the app matches, and the ranges come back on the original title so the pane can
 * highlight the hit without re-searching a folded string.
 */
import { foldArabicWithMap } from '../i18n/arabic-text'
import { flattenOutline, type OutlineEntry } from './types'

export interface OutlineMatch {
  id: string
  title: string
  /** Titles from the root down to this entry's parent, for context in the result row. */
  path: string[]
  /** Ranges on `title` to highlight, as `[start, end)` in original characters. */
  ranges: [number, number][]
}

export interface OutlineSearch {
  matches: OutlineMatch[]
  count: number
  emptyKey?: 'outline.search.empty'
}

export function searchOutline(entries: OutlineEntry[], query: string): OutlineSearch {
  const needle = foldArabicWithMap(query.trim()).text
  if (!needle)
    return {
      matches: flattenOutline(entries).map((e) => toMatch(e, [])),
      count: flattenOutline(entries).length,
    }

  const matches: OutlineMatch[] = []
  const walk = (list: OutlineEntry[], ancestors: string[]) => {
    for (const entry of list) {
      const folded = foldArabicWithMap(entry.title)
      const ranges: [number, number][] = []
      let from = 0
      for (;;) {
        const at = folded.text.indexOf(needle, from)
        if (at < 0) break
        const start = folded.map[at] ?? 0
        const end = (folded.map[at + needle.length - 1] ?? start) + 1
        ranges.push([start, end])
        from = at + needle.length
      }
      if (ranges.length > 0)
        matches.push({ id: entry.id, title: entry.title, path: ancestors, ranges })
      walk(entry.children, [...ancestors, entry.title])
    }
  }
  walk(entries, [])
  return matches.length > 0
    ? { matches, count: matches.length }
    : { matches, count: 0, emptyKey: 'outline.search.empty' }
}

function toMatch(entry: OutlineEntry, path: string[]): OutlineMatch {
  return { id: entry.id, title: entry.title, path, ranges: [] }
}

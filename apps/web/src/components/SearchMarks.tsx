/**
 * Marks inside a search snippet (QRY-005 rule 6). The ranges come from the engine, which marked
 * exactly what it matched, so this component only slices the text: it never looks for the query
 * words itself. The text that goes in is the text that comes out, with `<mark>` around the ranges.
 *
 * The mark carries a shape cue as well as a wash (bold + underline, see `.search-mark`), so a
 * forced-colors reader still sees which words matched.
 */
import React from 'react'
import { countLabel } from '@/lib/count-format'

export interface SearchMarkRange {
  /** Offset of the first matched character in `text`. */
  start: number
  /** Offset one past the last matched character. */
  end: number
}

export function Marked({ text, ranges }: { text: string; ranges?: readonly SearchMarkRange[] }) {
  if (!text || !ranges || ranges.length === 0) return <>{text}</>
  const parts: React.ReactNode[] = []
  let cursor = 0
  for (const range of ranges) {
    // A range outside the text or overlapping an earlier one is skipped, never patched up.
    if (range.start < cursor || range.end > text.length || range.end <= range.start) continue
    if (range.start > cursor)
      parts.push(
        <React.Fragment key={`t${cursor}`}>{text.slice(cursor, range.start)}</React.Fragment>,
      )
    parts.push(
      <mark key={`m${range.start}`} className="search-mark">
        {text.slice(range.start, range.end)}
      </mark>,
    )
    cursor = range.end
  }
  if (cursor < text.length)
    parts.push(<React.Fragment key={`t${cursor}`}>{text.slice(cursor)}</React.Fragment>)
  return <>{parts}</>
}

/**
 * '3 matches' when the row holds more than one; nothing when it holds one (rule 8).
 *
 * Built here rather than in a catalog, so it carries the reader's numerals and plural form
 * itself: English has one/other, and a language with a dual would otherwise read the English
 * word with an Arabic number.
 */
export function matchCountLabel(matchCount: number | undefined, locale?: string): string | null {
  if (!matchCount || matchCount < 2) return null
  return countLabel(locale, matchCount, { one: '{count} match', other: '{count} matches' })
}

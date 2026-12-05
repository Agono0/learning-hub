/**
 * Highlights grouped by part (spec 18/61 TKN-006).
 *
 * The grouping is by page, which is the same rule that keeps a highlight in its part after a range edit: a highlight
 * knows its page and its text, and the part is derived. A highlight on a page no part covers is kept in an unfiled
 * group and counted, because a highlight that disappears from the view because of an edit to a range is exactly the
 * kind of loss the reader would never think to look for.
 */

import { partAt, type PageRange } from './split'

export interface PartHighlight {
  id: string
  page: number
  text: string
  /** ISO instant the highlight was made. */
  createdAt?: string
}

export interface HighlightGroup {
  partId: string | null
  name: string
  items: PartHighlight[]
  count: number
}

/** One group per part in part order, then the unfiled group when it has anything in it. */
export function groupByPart(
  parts: readonly PageRange[],
  highlights: readonly PartHighlight[],
): HighlightGroup[] {
  const groups: HighlightGroup[] = parts.map((part) => ({
    partId: part.id,
    name: part.name,
    items: [],
    count: 0,
  }))
  const unfiled: PartHighlight[] = []
  for (const highlight of highlights) {
    const part = partAt(parts, highlight.page)
    if (!part) {
      unfiled.push(highlight)
      continue
    }
    const group = groups.find((item) => item.partId === part.id)!
    group.items.push(highlight)
  }
  for (const group of groups) {
    group.items.sort((a, b) => a.page - b.page)
    group.count = group.items.length
  }
  if (unfiled.length > 0) {
    unfiled.sort((a, b) => a.page - b.page)
    groups.push({ partId: null, name: '', items: unfiled, count: unfiled.length })
  }
  return groups
}

export interface HighlightFilter {
  partId?: string | null
  query?: string
  fromPage?: number
  toPage?: number
}

/** Filters inside the current grouping: a part, a page window, and text that matches case insensitively. */
export function filterHighlights(
  highlights: readonly PartHighlight[],
  parts: readonly PageRange[],
  filter: HighlightFilter = {},
): PartHighlight[] {
  const query = filter.query?.toLowerCase().trim() ?? ''
  return highlights.filter((highlight) => {
    if (filter.partId !== undefined) {
      const part = partAt(parts, highlight.page)
      if ((part?.id ?? null) !== filter.partId) return false
    }
    if (filter.fromPage !== undefined && highlight.page < filter.fromPage) return false
    if (filter.toPage !== undefined && highlight.page > filter.toPage) return false
    if (query !== '' && !highlight.text.toLowerCase().includes(query)) return false
    return true
  })
}

/** The counts the header shows: total, and per part in part order. */
export function highlightCounts(
  parts: readonly PageRange[],
  highlights: readonly PartHighlight[],
): { total: number; byPart: Array<{ id: string | null; count: number }> } {
  const groups = groupByPart(parts, highlights)
  return {
    total: highlights.length,
    byPart: groups.map((group) => ({ id: group.partId, count: group.count })),
  }
}

/** Keyboard order: the groups in part order, then each group's highlights by page, so a list is walkable with arrows. */
export function flatOrder(groups: readonly HighlightGroup[]): PartHighlight[] {
  return groups.flatMap((group) => group.items)
}

/** The rows an export writes, one per highlight with its part name, in page order. */
export function exportRows(
  parts: readonly PageRange[],
  highlights: readonly PartHighlight[],
): Array<{ part: string; page: number; id: string }> {
  return highlights
    .map((highlight) => ({
      part: partAt(parts, highlight.page)?.name ?? '',
      page: highlight.page,
      id: highlight.id,
    }))
    .sort((a, b) => a.page - b.page || a.id.localeCompare(b.id))
}

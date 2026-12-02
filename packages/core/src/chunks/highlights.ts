/**
 * Part level highlights view (spec 18.61 TKN-006).
 *
 * Highlights are grouped by the part their page falls in, computed now rather
 * than stored, so editing a range regroups them without touching a highlight.
 * A highlight on a page no part covers is kept under a null group instead of
 * being dropped: it exists, the parts just do not cover it yet.
 */

import { partOfPage, type PartRange } from './split'

export interface PageHighlight {
  id: string
  page: number
}

export interface HighlightGroup {
  partId: string | null
  name: string | null
  count: number
  ids: string[]
}

/** Rule 1 and 2: one group per part, in part order, with counts. */
export function groupByPart(
  parts: PartRange[],
  highlights: PageHighlight[],
  opts: { filterPartId?: string | null } = {},
): HighlightGroup[] {
  const groups: HighlightGroup[] = parts.map((part) => ({
    partId: part.id,
    name: part.name,
    count: 0,
    ids: [],
  }))
  const loose: HighlightGroup = { partId: null, name: null, count: 0, ids: [] }
  for (const highlight of highlights) {
    const part = partOfPage(parts, highlight.page)
    const group = part ? groups.find((candidate) => candidate.partId === part.id) : loose
    if (!group) continue
    group.count += 1
    group.ids.push(highlight.id)
  }
  if (loose.count > 0) groups.push(loose)
  if (opts.filterPartId === undefined) return groups
  return groups.filter((group) => group.partId === opts.filterPartId)
}

/** Rule 4: the rows an export writes, one per highlight with its part name. */
export function exportRows(
  parts: PartRange[],
  highlights: PageHighlight[],
): Array<{ part: string; page: number; id: string }> {
  return highlights
    .map((highlight) => ({
      part: partOfPage(parts, highlight.page)?.name ?? '',
      page: highlight.page,
      id: highlight.id,
    }))
    .sort((a, b) => a.page - b.page || a.id.localeCompare(b.id))
}

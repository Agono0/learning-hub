/**
 * Dead end pages (spec 05.17, KNW-313).
 *
 * A dead end is a page that links to nothing: no outgoing page link, block
 * reference or database relation. External links do not count, so a page whose
 * only links leave the workspace is still a dead end.
 */

/** Pages shorter than this are stubs and are exempt (KNW-313 rule 2). */
export const DEAD_END_MIN_WORDS = 20

/** Suggestions offered per row come from the link suggester (KNW-070). */
export const MAX_DEAD_END_SUGGESTIONS = 5

export interface DeadEndPageFacts {
  id: string
  title: string
  spaceId: string
  createdAt: number
  /** Words in the page body, counted by the editor's segmentation (PGS-370). */
  wordCount: number
  /** Links that leave the workspace. They never make a page a non dead end. */
  externalLinks?: number
  trashedAt?: number | null
  readable?: boolean
}

export interface DeadEndLinkFacts {
  /** Pages with at least one outgoing internal edge. */
  outgoing: Iterable<string>
  /** How many edges point at each page, for the sort. */
  incomingCount: Iterable<[string, number]>
}

export type DeadEndExemption = 'stub' | 'trashed' | 'unreadable'

export interface DeadEndRow {
  id: string
  title: string
  spaceId: string
  createdAt: number
  incoming: number
}

export interface DeadEndList {
  /** Most linked first: a much linked dead end is the one worth expanding. */
  deadEnds: DeadEndRow[]
  /** Pages left out with the reason, for the collapsed group (rule 7). */
  exempt: (DeadEndRow & { reason: DeadEndExemption })[]
}

/**
 * The dead end list for a workspace. Pages under the stub length, trashed pages
 * and pages the reader cannot open are left out with their reason.
 */
export function findDeadEnds(
  pages: DeadEndPageFacts[],
  links: DeadEndLinkFacts,
  _now?: number,
): DeadEndList {
  const outgoing = new Set<string>(links.outgoing)
  const incoming = new Map<string, number>(links.incomingCount)
  const deadEnds: DeadEndRow[] = []
  const exempt: (DeadEndRow & { reason: DeadEndExemption })[] = []
  for (const page of pages) {
    const row: DeadEndRow = {
      id: page.id,
      title: page.title,
      spaceId: page.spaceId,
      createdAt: page.createdAt,
      incoming: incoming.get(page.id) ?? 0,
    }
    const reason = deadEndExemption(page)
    if (reason) {
      exempt.push({ ...row, reason })
      continue
    }
    if (!outgoing.has(page.id)) deadEnds.push(row)
  }
  const order = (a: DeadEndRow, b: DeadEndRow) =>
    b.incoming - a.incoming || a.createdAt - b.createdAt || a.id.localeCompare(b.id)
  deadEnds.sort(order)
  exempt.sort(order)
  return { deadEnds, exempt }
}

/** Why a page is left out of the dead end list, or null when it may appear. */
export function deadEndExemption(page: DeadEndPageFacts): DeadEndExemption | null {
  if (page.readable === false) return 'unreadable'
  if (page.trashedAt != null) return 'trashed'
  if (page.wordCount < DEAD_END_MIN_WORDS) return 'stub'
  return null
}

/** A suggestion the link suggester (KNW-070) offers for a dead end. */
export interface DeadEndSuggestion {
  id: string
  title: string
}

/**
 * Attach up to five suggester picks to each dead end row (KNW-313 rule 5). The
 * suggester is passed in, so this stays a pure join and the list keeps its sort.
 */
export function attachSuggestions<T extends DeadEndRow>(
  rows: T[],
  suggest: (row: DeadEndRow) => DeadEndSuggestion[],
): (T & { suggestions: DeadEndSuggestion[] })[] {
  return rows.map((row) => ({
    ...row,
    suggestions: suggest(row).slice(0, MAX_DEAD_END_SUGGESTIONS),
  }))
}

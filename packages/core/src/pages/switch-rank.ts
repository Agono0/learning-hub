/**
 * Quick switch ranking (spec 04 PGS-274). Pure: the overlay hands in the pages it can read plus the
 * three source lists, and gets back the rows to draw. No rule lives in the component.
 *
 * Rules applied here:
 * - Empty query: up to 8 entries, open tabs first, then favorites, then recents, duplicates removed
 *   in that order (rule 1). Within a source the caller's order is kept.
 * - Typed query: a prefix match outranks a substring match, and a page that is a favorite or an open
 *   tab gets one fixed boost (rule 2). Matching is case-insensitive on the trimmed title.
 * - Deterministic: ties break by most recent open time, then by title in code point order (rule 3).
 * - The path shows at most 2 parent titles; a longer chain keeps the nearest two behind an ellipsis
 *   (rule 4).
 * - A page the person cannot read is never listed; a locked page still is (rule 5).
 */

export const SWITCH_EMPTY_LIMIT = 8
export const SWITCH_PREFIX_SCORE = 100
export const SWITCH_SUBSTRING_SCORE = 50
/** One fixed boost for a favorite or an open tab. It is added once, never per source. */
export const SWITCH_SOURCE_BOOST = 20
export const SWITCH_PATH_MAX_PARENTS = 2
export const SWITCH_PATH_ELLIPSIS = '\u2026'

export interface SwitchCandidate {
  id: string
  title: string
  /** Ancestor titles from the root down to the direct parent. */
  parentTitles: readonly string[]
  /** Epoch ms of the last time the person opened this page; 0 when never. */
  openedAt: number
  canRead: boolean
  locked?: boolean
}

export interface SwitchSources {
  /** Open tab page ids in tab order. */
  tabs: readonly string[]
  /** Favorite page ids in pin order. */
  favorites: readonly string[]
  /** Recent page ids, most recent first. */
  recents: readonly string[]
}

export type SwitchSource = 'tab' | 'favorite' | 'recent' | 'match'

export interface SwitchRow {
  id: string
  title: string
  /** Short path: at most two parent titles, led by an ellipsis when more were dropped. */
  path: string[]
  source: SwitchSource
  isFavorite: boolean
  isTab: boolean
  locked: boolean
  score: number
}

/** The path the row shows: the nearest two parents, with an ellipsis in front when others were cut. */
export function switchPath(parentTitles: readonly string[]): string[] {
  if (parentTitles.length <= SWITCH_PATH_MAX_PARENTS) return [...parentTitles]
  return [SWITCH_PATH_ELLIPSIS, ...parentTitles.slice(-SWITCH_PATH_MAX_PARENTS)]
}

function compareCodePoints(a: string, b: string): number {
  const x = Array.from(a)
  const y = Array.from(b)
  const n = Math.min(x.length, y.length)
  for (let i = 0; i < n; i++) {
    const d = x[i]!.codePointAt(0)! - y[i]!.codePointAt(0)!
    if (d !== 0) return d
  }
  return x.length - y.length
}

function rowFor(
  c: SwitchCandidate,
  source: SwitchSource,
  score: number,
  tabs: ReadonlySet<string>,
  favorites: ReadonlySet<string>,
): SwitchRow {
  return {
    id: c.id,
    title: c.title,
    path: switchPath(c.parentTitles),
    source,
    isFavorite: favorites.has(c.id),
    isTab: tabs.has(c.id),
    locked: c.locked === true,
    score,
  }
}

export function rankSwitch(
  candidates: readonly SwitchCandidate[],
  sources: SwitchSources,
  query: string,
  limit: number = SWITCH_EMPTY_LIMIT,
): SwitchRow[] {
  const readable = new Map<string, SwitchCandidate>()
  for (const c of candidates) if (c.canRead) readable.set(c.id, c)
  const tabs = new Set(sources.tabs)
  const favorites = new Set(sources.favorites)
  const q = query.trim().toLowerCase()

  if (q === '') {
    const rows: SwitchRow[] = []
    const seen = new Set<string>()
    const groups: Array<[SwitchSource, readonly string[]]> = [
      ['tab', sources.tabs],
      ['favorite', sources.favorites],
      ['recent', sources.recents],
    ]
    for (const [source, ids] of groups) {
      for (const id of ids) {
        const c = readable.get(id)
        if (!c || seen.has(id)) continue
        seen.add(id)
        rows.push(rowFor(c, source, 0, tabs, favorites))
        if (rows.length >= limit) return rows
      }
    }
    return rows
  }

  const scored: Array<{ c: SwitchCandidate; row: SwitchRow }> = []
  for (const c of readable.values()) {
    const title = c.title.trim().toLowerCase()
    let score = 0
    if (title.startsWith(q)) score = SWITCH_PREFIX_SCORE
    else if (title.includes(q)) score = SWITCH_SUBSTRING_SCORE
    else continue
    if (tabs.has(c.id) || favorites.has(c.id)) score += SWITCH_SOURCE_BOOST
    scored.push({ c, row: rowFor(c, 'match', score, tabs, favorites) })
  }
  scored.sort(
    (a, b) =>
      b.row.score - a.row.score ||
      b.c.openedAt - a.c.openedAt ||
      compareCodePoints(a.c.title, b.c.title),
  )
  return scored.slice(0, limit).map((s) => s.row)
}

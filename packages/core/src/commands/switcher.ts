/**
 * Quick switcher ranking (pure).
 *
 * Takes a flat list of openable items (pages, legacy notes, daily notes) and
 * a query, and returns an ordered list of rows plus an optional "create"
 * row. Ranking = fuzzy score on title (best), alias, then parent path, plus
 * small boosts for recency, pinned items and exact-title matches.
 */
import { fuzzyMatch, foldCommandText } from './fuzzy'

export type SwitcherKind = 'page' | 'note' | 'daily'

/** One thing the switcher can open. */
export interface SwitcherItem {
  /** Unique across kinds, e.g. `page:01H...` or `note:42`. */
  id: string
  kind: SwitcherKind
  title: string
  /** Alternate names (aliases from properties, slugs). */
  aliases?: readonly string[]
  /** Parent titles from the root, shown dimmed after the title. */
  path?: readonly string[]
  /** Epoch ms of the last edit; drives the empty-query ordering. */
  updatedAt?: number
  pinned?: boolean
}

/** A ranked row. `field` says which text matched so the UI knows what to highlight. */
export interface SwitcherRow {
  type: 'item'
  item: SwitcherItem
  score: number
  field: 'title' | 'alias' | 'path' | 'none'
  /** Match indices into `title`, `alias` or the joined path (per `field`). */
  indices: number[]
  /** The alias that matched, when `field` is `alias`. */
  alias?: string
  recent: boolean
}

/** The synthetic "create a note with this title" row. */
export interface SwitcherCreateRow {
  type: 'create'
  title: string
}

export type SwitcherResultRow = SwitcherRow | SwitcherCreateRow

export interface SwitcherOptions {
  /** Item ids, most recent first. */
  recents?: readonly string[]
  /** Cap on returned item rows. Default 50. */
  limit?: number
  /** Rows shown for an empty query. Default 12. */
  emptyLimit?: number
  /** Offer a create row when no title matches exactly. Default true. */
  allowCreate?: boolean
}

export const SWITCHER_RECENT_MAX = 20

/** Move `id` to the front of a recents list, de-duplicated and capped. */
export function pushRecent(
  recents: readonly string[],
  id: string,
  max: number = SWITCHER_RECENT_MAX,
): string[] {
  return [id, ...recents.filter((r) => r !== id)].slice(0, max)
}

/** Remove ids that no longer exist so deleted notes disappear from the recents list. */
export function pruneRecents(recents: readonly string[], liveIds: ReadonlySet<string>): string[] {
  return recents.filter((r) => liveIds.has(r))
}

/** Parse a stored recents value defensively. */
export function parseRecents(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const v: unknown = JSON.parse(raw)
    if (!Array.isArray(v)) return []
    return v.filter((x): x is string => typeof x === 'string').slice(0, SWITCHER_RECENT_MAX)
  } catch {
    return []
  }
}

const RECENT_BONUS_MAX = 12
const PINNED_BONUS = 6
const EXACT_TITLE_BONUS = 60
const ALIAS_PENALTY = 4
const PATH_PENALTY = 10

/** Collapse whitespace and trim, the same way a title is stored. */
export function cleanTitle(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

const KIND_PREFIXES: Record<string, SwitcherKind> = {
  'page:': 'page',
  'p:': 'page',
  'note:': 'note',
  'n:': 'note',
  'daily:': 'daily',
  'd:': 'daily',
}

/**
 * Split an optional kind filter off the query: `d: standup` shows only daily
 * notes matching "standup". The prefix must be at the very start and is
 * case-insensitive; anything else is part of the title query.
 */
export function parseSwitcherQuery(raw: string): { kind: SwitcherKind | null; query: string } {
  const text = raw.trimStart()
  const lower = text.toLowerCase()
  for (const [prefix, kind] of Object.entries(KIND_PREFIXES))
    if (lower.startsWith(prefix)) return { kind, query: cleanTitle(text.slice(prefix.length)) }
  return { kind: null, query: cleanTitle(raw) }
}

/** Rank `items` for `query`. A kind prefix (`d:`, `p:`, `n:`) narrows the list first. */
export function rankSwitcher(
  allItems: readonly SwitcherItem[],
  rawQuery: string,
  opts: SwitcherOptions = {},
): SwitcherResultRow[] {
  const parsed = parseSwitcherQuery(rawQuery)
  const items = parsed.kind ? allItems.filter((i) => i.kind === parsed.kind) : allItems
  const q = parsed.query
  const recents = opts.recents ?? []
  const recentIndex = new Map(recents.map((id, i) => [id, i]))
  const limit = opts.limit ?? 50

  if (q === '') {
    const rows: SwitcherRow[] = []
    const byId = new Map(items.map((i) => [i.id, i]))
    for (const id of recents) {
      const item = byId.get(id)
      if (item)
        rows.push({ type: 'item', item, score: 0, field: 'none', indices: [], recent: true })
    }
    const rest = items
      .filter((i) => !recentIndex.has(i.id))
      .sort(
        (a, b) =>
          Number(!!b.pinned) - Number(!!a.pinned) ||
          (b.updatedAt ?? 0) - (a.updatedAt ?? 0) ||
          a.title.localeCompare(b.title),
      )
    for (const item of rest)
      rows.push({ type: 'item', item, score: 0, field: 'none', indices: [], recent: false })
    return rows.slice(0, opts.emptyLimit ?? 12)
  }

  const rows: SwitcherRow[] = []
  for (const item of items) {
    let best: {
      score: number
      field: SwitcherRow['field']
      indices: number[]
      alias?: string
    } | null = null
    const t = fuzzyMatch(q, item.title)
    if (t) best = { score: t.score, field: 'title', indices: t.indices }
    for (const alias of item.aliases ?? []) {
      const a = fuzzyMatch(q, alias)
      if (a && (!best || a.score - ALIAS_PENALTY > best.score))
        best = { score: a.score - ALIAS_PENALTY, field: 'alias', indices: a.indices, alias }
    }
    if (item.path && item.path.length > 0) {
      const joined = item.path.join(' / ')
      const p = fuzzyMatch(q, joined)
      if (p && (!best || p.score - PATH_PENALTY > best.score))
        best = { score: p.score - PATH_PENALTY, field: 'path', indices: p.indices }
    }
    if (!best) continue
    let score = best.score
    if (foldCommandText(item.title) === foldCommandText(q)) score += EXACT_TITLE_BONUS
    const ri = recentIndex.get(item.id)
    if (ri !== undefined) score += Math.max(0, RECENT_BONUS_MAX - ri)
    if (item.pinned) score += PINNED_BONUS
    rows.push({ type: 'item', item, ...best, score, recent: ri !== undefined })
  }
  rows.sort(
    (a, b) =>
      b.score - a.score ||
      (b.item.updatedAt ?? 0) - (a.item.updatedAt ?? 0) ||
      a.item.title.localeCompare(b.item.title),
  )
  const out: SwitcherResultRow[] = rows.slice(0, limit)
  const wantsCreate = opts.allowCreate !== false
  const exact = items.some((i) => foldCommandText(cleanTitle(i.title)) === foldCommandText(q))
  if (wantsCreate && !exact) out.push({ type: 'create', title: q })
  return out
}

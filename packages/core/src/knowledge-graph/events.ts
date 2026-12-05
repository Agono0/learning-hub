/**
 * Link event log and graph history (spec 05.23 KNW-370..374).
 *
 * Link adds and removals are logged so the graph can be rebuilt for a
 * past date. Events never store link text, only ids (KNW-370 rule 6).
 * Events older than the retention window fold into monthly counts
 * (rule 2). Backfilled events are marked (rule 3) and any reconstruction
 * before the log start is reported incomplete (rule 4). Pure functions;
 * the db layer owns storage and the transaction with the link write
 * (rule 5).
 */

export type LinkEventKind = 'add' | 'remove'

export interface LinkEvent {
  id: string
  workspaceId: string
  /** Page ids only; never titles or link text (rule 6). */
  sourceId: string
  targetId: string | null
  kind: LinkEventKind
  /** Actor id, or the deletion-safe replacement. */
  actorId: string
  /** Unix milliseconds. */
  createdAt: number
  /** True when the event came from the backfill of existing links (rule 3). */
  backfilled: boolean
}

/** Account deletion replaces the actor with this (rule 8). */
export const DELETED_ACTOR = 'someone'

/** Events are kept 2 years, then fold into monthly counts (rule 2). */
export const LINK_EVENT_RETENTION_MS = 2 * 365 * 24 * 60 * 60 * 1000

export interface MonthlyLinkCount {
  /** `YYYY-MM` in UTC. */
  month: string
  added: number
  removed: number
}

export function monthKey(at: number): string {
  const d = new Date(at)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Fold events older than the retention window into monthly counts. */
export function foldExpiredEvents(
  events: readonly LinkEvent[],
  now: number,
): { kept: LinkEvent[]; folded: MonthlyLinkCount[] } {
  const cutoff = now - LINK_EVENT_RETENTION_MS
  const kept: LinkEvent[] = []
  const counts = new Map<string, { added: number; removed: number }>()
  for (const e of events) {
    if (e.createdAt >= cutoff) {
      kept.push(e)
      continue
    }
    const cur = counts.get(monthKey(e.createdAt)) ?? { added: 0, removed: 0 }
    if (e.kind === 'add') cur.added += 1
    else cur.removed += 1
    counts.set(monthKey(e.createdAt), cur)
  }
  const folded = [...counts.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([month, c]) => ({ month, ...c }))
  return { kept, folded }
}

/**
 * The earliest trustworthy day of the log: the first non-backfilled
 * event. Before it the graph is incomplete (rule 4). Null when the log
 * holds only backfilled events or is empty.
 */
export function logStart(events: readonly LinkEvent[]): number | null {
  const live = events.filter((e) => !e.backfilled)
  if (live.length === 0) return null
  return Math.min(...live.map((e) => e.createdAt))
}

export interface HistoricalGraph {
  /** Page ids present on the date. */
  nodeIds: Set<string>
  /** Directed links present on the date. */
  links: { sourceId: string; targetId: string }[]
  /** True when the date precedes the log start (rule 4 / KNW-371 rule 8). */
  incomplete: boolean
}

/**
 * Rebuild the graph as of `at` from the event log: apply events in time
 * order up to the date. A node appears when its first link event lands
 * and disappears when it has no remaining links; pages without any link
 * event on or before the date are outside the log's knowledge.
 */
export function graphAt(events: readonly LinkEvent[], at: number): HistoricalGraph {
  const ordered = [...events].sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1))
  const live = new Map<string, { sourceId: string; targetId: string }>()
  const start = logStart(events)
  for (const e of ordered) {
    if (e.createdAt > at) break
    if (e.targetId === null) continue
    const key = `${e.sourceId}>${e.targetId}`
    if (e.kind === 'add') live.set(key, { sourceId: e.sourceId, targetId: e.targetId })
    else live.delete(key)
  }
  const links = [...live.values()].sort(
    (a, b) =>
      (a.sourceId < b.sourceId ? -1 : a.sourceId > b.sourceId ? 1 : 0) ||
      (a.targetId < b.targetId ? -1 : 1),
  )
  const nodeIds = new Set<string>()
  for (const l of links) {
    nodeIds.add(l.sourceId)
    nodeIds.add(l.targetId)
  }
  return { nodeIds, links, incomplete: start === null || at < start }
}

/* -------------------------------------------------------------------------- */
/* Growth statistics (KNW-373)                                                 */
/* -------------------------------------------------------------------------- */

/** The panel covers at most the last 24 months (KNW-373 rule 7). */
export const GROWTH_STATS_MONTHS = 24

export interface GrowthPoint {
  /** First day of the month, `YYYY-MM-DD` UTC. */
  month: string
  pages: number
  links: number
  avgLinksPerPage: number
  linksAddedThisWeek: number
  /** Hollow in the chart: the point sits before the log start (rule 4). */
  incomplete: boolean
}

/**
 * Monthly counts and rates from the event log. `pageCreatedAt` supplies
 * page creation times so the pages count includes pages with no links;
 * counts come from the log and stored rows only, never estimates
 * (rule 3).
 */
export function growthSeries(
  events: readonly LinkEvent[],
  pageCreatedAt: ReadonlyMap<string, number>,
  now: number,
  months: number = GROWTH_STATS_MONTHS,
): GrowthPoint[] {
  const start = logStart(events)
  const out: GrowthPoint[] = []
  const cursor = new Date(now)
  cursor.setUTCDate(1)
  cursor.setUTCHours(0, 0, 0, 0)
  const points: number[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(cursor)
    d.setUTCMonth(d.getUTCMonth() - i)
    points.push(d.getTime())
  }
  const week = 7 * 24 * 60 * 60 * 1000
  for (const point of points) {
    const monthEnd = new Date(point)
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1)
    const end = Math.min(monthEnd.getTime(), now)
    const at = graphAt(events, end)
    let pages = 0
    for (const created of pageCreatedAt.values()) if (created <= end) pages += 1
    const linksAddedThisWeek = events.filter(
      (e) => e.kind === 'add' && e.createdAt > end - week && e.createdAt <= end,
    ).length
    out.push({
      month: monthKey(point),
      pages,
      links: at.links.length,
      avgLinksPerPage: pages === 0 ? 0 : Math.round((at.links.length / pages) * 100) / 100,
      linksAddedThisWeek,
      incomplete: start === null || end < start,
    })
  }
  return out
}

/** CSV of the growth table (KNW-373 rule 6). */
export function growthCsv(points: readonly GrowthPoint[]): string {
  const rows = points.map(
    (p) =>
      `${p.month},${p.pages},${p.links},${p.avgLinksPerPage},${p.linksAddedThisWeek},${p.incomplete ? 'incomplete' : 'complete'}`,
  )
  return ['month,pages,links,avg_links_per_page,links_added_week,history', ...rows].join('\n')
}

/* -------------------------------------------------------------------------- */
/* Cluster compare (KNW-374)                                                   */
/* -------------------------------------------------------------------------- */

export interface ClusterInfo {
  /** Stable id from the community method. */
  id: string
  /** Most linked page title; null under 3 pages (rules 4-5). */
  label: string | null
  pageIds: string[]
}

export type ClusterChangeKind = 'new' | 'merged' | 'split' | 'same'

export interface ClusterChange {
  kind: ClusterChangeKind
  before: string[]
  after: string[]
  size: number
}

/**
 * Match clusters between two dates: two clusters are "the same" when they
 * share over half of the smaller membership (rule 2). Clusters in the
 * later set with no match are new; a later cluster matching several
 * earlier ones is a merge; an earlier cluster matching several later
 * ones split.
 */
export function compareClusters(
  before: readonly ClusterInfo[],
  after: readonly ClusterInfo[],
): { pairs: { beforeId: string; afterId: string }[]; changes: ClusterChange[] } {
  const overlap = (a: readonly string[], b: readonly string[]) => {
    const set = new Set(a)
    const shared = b.filter((id) => set.has(id)).length
    return shared / Math.max(1, Math.min(a.length, b.length))
  }
  const pairs: { beforeId: string; afterId: string }[] = []
  const changes: ClusterChange[] = []
  const matchedAfter = new Map<string, string[]>()
  for (const b of before) {
    const hits = after.filter((a) => overlap(b.pageIds, a.pageIds) > 0.5)
    if (hits.length === 0) continue
    for (const h of hits) {
      pairs.push({ beforeId: b.id, afterId: h.id })
      matchedAfter.set(h.id, [...(matchedAfter.get(h.id) ?? []), b.id])
    }
    if (hits.length > 1) {
      changes.push({
        kind: 'split',
        before: [b.id],
        after: hits.map((h) => h.id),
        size: b.pageIds.length,
      })
    }
  }
  for (const a of after) {
    const sources = matchedAfter.get(a.id) ?? []
    if (sources.length === 0) {
      changes.push({ kind: 'new', before: [], after: [a.id], size: a.pageIds.length })
    } else if (sources.length > 1) {
      changes.push({ kind: 'merged', before: sources, after: [a.id], size: a.pageIds.length })
    }
  }
  return { pairs, changes }
}

/** The label is the most linked page title; null under 3 pages (rules 4-5). */
export function clusterLabel(
  pageIds: readonly string[],
  title: (id: string) => string | null,
  linkCount: (id: string) => number,
): string | null {
  if (pageIds.length < 3) return null
  const best = [...pageIds].sort((a, b) => linkCount(b) - linkCount(a) || (a < b ? -1 : 1))[0]
  return title(best)
}

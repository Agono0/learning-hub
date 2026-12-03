/**
 * Link analytics over the link index (spec 05 KNW-160, KNW-161, KNW-700). Pure: callers pass the
 * live pages and the index rows, so the same numbers come out of the API, the panel and a test.
 *
 * Counting rules, all from KNW-160:
 *   - in-degree counts DISTINCT source pages, the raw count counts every link, both are returned;
 *   - a link to a trashed page is `trashed`, a link that resolved to nothing is `unresolved`, and
 *     neither is dropped from the counts;
 *   - a page is an orphan only with no incoming link AND no parent page, so a child is not one;
 *   - a link from a page to itself is not an incoming link for that page.
 * Rows whose target is a block or a heading belong to the page that owns them, so they are counted
 * by the caller before this module sees them (the repo maps them to `targetId = pageId`).
 */

export interface StatPage {
  id: string
  title: string
  parentId: string | null
  /** Soft-delete time; a link to a page with a value here is `trashed`. */
  deletedAt: number | null
}

export interface StatLink {
  /** The page the link is written in. */
  sourcePageId: string
  /** The page the link points at (empty when it resolved to nothing). */
  targetPageId: string
  linkType: 'link' | 'embed' | 'mention'
  context: string
  /** True when the link resolved to nothing in the index (`resolvedKind` of `none`). */
  unresolved: boolean
}

export type LinkState = 'resolved' | 'trashed' | 'unresolved'

export interface StateCounts {
  resolved: number
  trashed: number
  unresolved: number
}

export interface TypeCounts {
  link: number
  embed: number
  mention: number
}

export interface PageLinkStats {
  pageId: string
  /** Distinct live source pages that link here. */
  inDegree: number
  /** Every incoming link, duplicates included. */
  rawIn: number
  /** Distinct targets this page links to. */
  outDegree: number
  rawOut: number
  /** Outgoing links by state of their target. */
  outByState: StateCounts
  /** Incoming links by type, and outgoing links by type. */
  inByType: TypeCounts
  outByType: TypeCounts
  /** Links (in either direction written by this page) that carry a non-empty context. */
  contextLinks: number
  /** Share of this page's outgoing links with a context, 0 when it writes none. */
  contextShare: number
}

export const BACKLINK_PAGE_SIZE = 500
export const HUB_MEDIAN_FACTOR = 3
export const LONG_LINK_LIST = 200

const emptyType = (): TypeCounts => ({ link: 0, embed: 0, mention: 0 })
const emptyState = (): StateCounts => ({ resolved: 0, trashed: 0, unresolved: 0 })

function stateOf(link: StatLink, byId: ReadonlyMap<string, StatPage>): LinkState {
  if (link.unresolved || !link.targetPageId) return 'unresolved'
  const target = byId.get(link.targetPageId)
  if (!target) return 'unresolved'
  return target.deletedAt === null ? 'resolved' : 'trashed'
}

function hasContext(link: StatLink): boolean {
  return link.context.trim().length > 0
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** Counts for one page. Links written by trashed pages are ignored: they are not in the vault. */
export function computePageLinkStats(
  pageId: string,
  pages: readonly StatPage[],
  links: readonly StatLink[],
): PageLinkStats {
  const byId = new Map(pages.map((p) => [p.id, p]))
  const liveSource = (id: string) => byId.get(id)?.deletedAt === null
  const inSources = new Set<string>()
  const outTargets = new Set<string>()
  const inByType = emptyType()
  const outByType = emptyType()
  const outByState = emptyState()
  let rawIn = 0
  let rawOut = 0
  let contextOut = 0
  for (const link of links) {
    if (!liveSource(link.sourcePageId)) continue
    if (link.sourcePageId === pageId) {
      rawOut++
      outByType[link.linkType]++
      outByState[stateOf(link, byId)]++
      if (link.targetPageId) outTargets.add(link.targetPageId)
      if (hasContext(link)) contextOut++
    }
    if (link.targetPageId === pageId && link.sourcePageId !== pageId && !link.unresolved) {
      rawIn++
      inByType[link.linkType]++
      inSources.add(link.sourcePageId)
    }
  }
  return {
    pageId,
    inDegree: inSources.size,
    rawIn,
    outDegree: outTargets.size,
    rawOut,
    outByState,
    inByType,
    outByType,
    contextLinks: contextOut,
    contextShare: rawOut === 0 ? 0 : contextOut / rawOut,
  }
}

export interface DegreeBucket {
  /** `0`, `1`, `2`, `3-5`, `6-10` or `11+`. */
  label: string
  pages: number
}

export interface VaultLinkStats {
  pages: number
  links: number
  byState: StateCounts
  byType: TypeCounts
  contextLinks: number
  contextShare: number
  inDegree: DegreeBucket[]
  outDegree: DegreeBucket[]
  /** Pages with no incoming link and no parent page, in title order. */
  orphans: { id: string; title: string }[]
  /** `true` when there is nothing to report, so the panel shows its empty state, not a zero table. */
  empty: boolean
}

const BUCKETS: { label: string; max: number }[] = [
  { label: '0', max: 0 },
  { label: '1', max: 1 },
  { label: '2', max: 2 },
  { label: '3-5', max: 5 },
  { label: '6-10', max: 10 },
  { label: '11+', max: Number.POSITIVE_INFINITY },
]

export function bucketDegrees(degrees: readonly number[]): DegreeBucket[] {
  const out = BUCKETS.map((b) => ({ label: b.label, pages: 0 }))
  for (const d of degrees) {
    const i = BUCKETS.findIndex((b) => d <= b.max)
    out[i]!.pages++
  }
  return out
}

/** Distinct incoming sources per live page. */
function inDegrees(pages: readonly StatPage[], links: readonly StatLink[]): Map<string, number> {
  const live = new Map(pages.filter((p) => p.deletedAt === null).map((p) => [p.id, p]))
  const sources = new Map<string, Set<string>>()
  for (const link of links) {
    if (link.unresolved || !live.has(link.sourcePageId) || !live.has(link.targetPageId)) continue
    if (link.sourcePageId === link.targetPageId) continue
    let set = sources.get(link.targetPageId)
    if (!set) sources.set(link.targetPageId, (set = new Set()))
    set.add(link.sourcePageId)
  }
  return new Map([...live.keys()].map((id) => [id, sources.get(id)?.size ?? 0]))
}

export function computeVaultLinkStats(
  pages: readonly StatPage[],
  links: readonly StatLink[],
): VaultLinkStats {
  const byId = new Map(pages.map((p) => [p.id, p]))
  const live = pages.filter((p) => p.deletedAt === null)
  const liveLinks = links.filter((l) => byId.get(l.sourcePageId)?.deletedAt === null)
  const byState = emptyState()
  const byType = emptyType()
  let contextLinks = 0
  const outTargets = new Map<string, Set<string>>()
  for (const link of liveLinks) {
    byState[stateOf(link, byId)]++
    byType[link.linkType]++
    if (hasContext(link)) contextLinks++
    if (link.targetPageId) {
      let set = outTargets.get(link.sourcePageId)
      if (!set) outTargets.set(link.sourcePageId, (set = new Set()))
      set.add(link.targetPageId)
    }
  }
  const incoming = inDegrees(pages, liveLinks)
  const orphans = live
    .filter((p) => (incoming.get(p.id) ?? 0) === 0 && p.parentId === null)
    .map((p) => ({ id: p.id, title: p.title }))
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
  return {
    pages: live.length,
    links: liveLinks.length,
    byState,
    byType,
    contextLinks,
    contextShare: liveLinks.length === 0 ? 0 : contextLinks / liveLinks.length,
    inDegree: bucketDegrees(live.map((p) => incoming.get(p.id) ?? 0)),
    outDegree: bucketDegrees(live.map((p) => outTargets.get(p.id)?.size ?? 0)),
    orphans,
    empty: liveLinks.length === 0,
  }
}

export interface HubRow {
  pageId: string
  title: string
  inDegree: number
}

export interface HealthThresholds {
  /** The median in-degree of pages with at least one backlink; the report states it. */
  medianInDegree: number
  hubAbove: number
  longListAbove: number
}

export interface LinkHealthReport {
  thresholds: HealthThresholds
  hubs: HubRow[]
  longLists: { pageId: string; title: string; outLinks: number }[]
  unresolved: { pageId: string; title: string; count: number }[]
}

/**
 * KNW-161: hubs are pages whose in-degree is more than three times the median in-degree of pages
 * with at least one backlink; a page with more than 200 outgoing links is a long list. The
 * thresholds are returned so the report can state them.
 */
export function computeLinkHealth(
  pages: readonly StatPage[],
  links: readonly StatLink[],
): LinkHealthReport {
  const incoming = inDegrees(pages, links)
  const nonZero = [...incoming.values()].filter((n) => n > 0)
  const med = median(nonZero)
  const hubAbove = med * HUB_MEDIAN_FACTOR
  const titles = new Map(pages.map((p) => [p.id, p.title]))
  const hubs: HubRow[] = [...incoming.entries()]
    .filter(([, n]) => n > 0 && n > hubAbove)
    .map(([pageId, inDegree]) => ({ pageId, title: titles.get(pageId) ?? '', inDegree }))
    .sort((a, b) => b.inDegree - a.inDegree || a.pageId.localeCompare(b.pageId))
  const liveIds = new Set(pages.filter((p) => p.deletedAt === null).map((p) => p.id))
  const out = new Map<string, number>()
  const broken = new Map<string, number>()
  for (const link of links) {
    if (!liveIds.has(link.sourcePageId)) continue
    out.set(link.sourcePageId, (out.get(link.sourcePageId) ?? 0) + 1)
    if (link.unresolved) broken.set(link.sourcePageId, (broken.get(link.sourcePageId) ?? 0) + 1)
  }
  return {
    thresholds: { medianInDegree: med, hubAbove, longListAbove: LONG_LINK_LIST },
    hubs,
    longLists: [...out.entries()]
      .filter(([, n]) => n > LONG_LINK_LIST)
      .map(([pageId, outLinks]) => ({ pageId, title: titles.get(pageId) ?? '', outLinks }))
      .sort((a, b) => b.outLinks - a.outLinks || a.pageId.localeCompare(b.pageId)),
    unresolved: [...broken.entries()]
      .map(([pageId, count]) => ({ pageId, title: titles.get(pageId) ?? '', count }))
      .sort((a, b) => b.count - a.count || a.pageId.localeCompare(b.pageId)),
  }
}

export interface BacklinkItem {
  sourcePageId: string
  sourceTitle: string
  /** Links from this source to the page. */
  links: number
  linkTypes: ('link' | 'embed' | 'mention')[]
  contexts: string[]
}

export interface BacklinkPage {
  items: BacklinkItem[]
  /** The true total of distinct sources, kept when the list is cut at the page size (rule 7). */
  total: number
  rawTotal: number
  /** Cursor for the next page: the last source title and id, or null at the end. */
  next: string | null
}

const encodeCursor = (title: string, id: string) =>
  `${encodeURIComponent(title)}~${encodeURIComponent(id)}`

function decodeCursor(cursor: string | null | undefined): [string, string] | null {
  if (!cursor) return null
  const at = cursor.lastIndexOf('~')
  if (at < 0) return null
  try {
    return [decodeURIComponent(cursor.slice(0, at)), decodeURIComponent(cursor.slice(at + 1))]
  } catch {
    return null
  }
}

/**
 * Backlinks of one page, grouped by source page and paged by source title (KNW-160 rule 7). The
 * panel shows the first 500 and a load more; the total stays true.
 */
export function pageBacklinks(
  pageId: string,
  pages: readonly StatPage[],
  links: readonly StatLink[],
  opts: {
    limit?: number
    cursor?: string | null
    /**
     * The source pages the reader may open (spec 11 PRM-037 rule 1). When given, a source page that
     * is not in it contributes nothing: no group, no title, no context and no id, and the total
     * counts only what the reader can see. Omit it only where there is no reader to filter for.
     */
    visibleSourceIds?: ReadonlySet<string>
  } = {},
): BacklinkPage {
  const limit = Math.max(1, Math.min(opts.limit ?? BACKLINK_PAGE_SIZE, BACKLINK_PAGE_SIZE))
  const byId = new Map(pages.map((p) => [p.id, p]))
  const groups = new Map<string, BacklinkItem>()
  let rawTotal = 0
  for (const link of links) {
    if (link.unresolved || link.targetPageId !== pageId || link.sourcePageId === pageId) continue
    const source = byId.get(link.sourcePageId)
    if (!source || source.deletedAt !== null) continue
    if (opts.visibleSourceIds && !opts.visibleSourceIds.has(source.id)) continue
    rawTotal++
    let item = groups.get(source.id)
    if (!item) {
      item = {
        sourcePageId: source.id,
        sourceTitle: source.title,
        links: 0,
        linkTypes: [],
        contexts: [],
      }
      groups.set(source.id, item)
    }
    item.links++
    if (!item.linkTypes.includes(link.linkType)) item.linkTypes.push(link.linkType)
    const ctx = link.context.trim()
    if (ctx && !item.contexts.includes(ctx)) item.contexts.push(ctx)
  }
  const all = [...groups.values()].sort(
    (a, b) =>
      a.sourceTitle.localeCompare(b.sourceTitle) || a.sourcePageId.localeCompare(b.sourcePageId),
  )
  const cur = decodeCursor(opts.cursor)
  const start = cur
    ? all.findIndex(
        (i) =>
          i.sourceTitle.localeCompare(cur[0]) > 0 ||
          (i.sourceTitle === cur[0] && i.sourcePageId > cur[1]),
      )
    : 0
  const from = start < 0 ? all.length : start
  const items = all.slice(from, from + limit)
  const last = items[items.length - 1]
  return {
    items,
    total: all.length,
    rawTotal,
    next:
      from + limit < all.length && last ? encodeCursor(last.sourceTitle, last.sourcePageId) : null,
  }
}

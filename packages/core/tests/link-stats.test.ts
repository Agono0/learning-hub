/**
 * Link analytics (spec 05 KNW-160, KNW-161). A fixture of 6 pages and 9 links covers duplicate
 * links, a trashed target, an unresolved target, a child page and a self link.
 */
import { describe, expect, it } from 'vitest'
import {
  BACKLINK_PAGE_SIZE,
  bucketDegrees,
  computeLinkHealth,
  computePageLinkStats,
  computeVaultLinkStats,
  median,
  pageBacklinks,
  type StatLink,
  type StatPage,
} from '../src/knowledge-graph/link-stats'

const page = (
  id: string,
  title: string,
  parentId: string | null = null,
  deletedAt: number | null = null,
): StatPage => ({
  id,
  title,
  parentId,
  deletedAt,
})
const link = (
  sourcePageId: string,
  targetPageId: string,
  extra: Partial<StatLink> = {},
): StatLink => ({
  sourcePageId,
  targetPageId,
  linkType: 'link',
  context: '',
  unresolved: false,
  ...extra,
})

const pages = [
  page('a', 'Alpha'),
  page('b', 'Beta'),
  page('c', 'Gamma'),
  page('child', 'Child', 'a'),
  page('gone', 'Gone', null, 5),
  page('lonely', 'Lonely'),
]
const links: StatLink[] = [
  link('a', 'b', { context: 'why' }),
  link('a', 'b'), // duplicate: raw 2, distinct 1
  link('c', 'b', { linkType: 'embed' }),
  link('a', 'gone'), // trashed target
  link('a', '', { unresolved: true }), // unresolved target
  link('b', 'a'),
  link('b', 'b'), // self link, never incoming
  link('c', 'a', { linkType: 'mention', context: '  ' }),
  link('gone', 'c'), // written by a trashed page, not in the vault
]

describe('page link stats', () => {
  it('counts distinct sources for in-degree and every link for the raw count, both labelled', () => {
    const s = computePageLinkStats('b', pages, links)
    expect(s.inDegree).toBe(2)
    expect(s.rawIn).toBe(3)
    expect(s.inByType).toEqual({ link: 2, embed: 1, mention: 0 })
  })

  it('separates resolved, trashed and unresolved outgoing links without dropping any', () => {
    const s = computePageLinkStats('a', pages, links)
    expect(s.rawOut).toBe(4)
    expect(s.outByState).toEqual({ resolved: 2, trashed: 1, unresolved: 1 })
    expect(s.outDegree).toBe(2)
  })

  it('counts context coverage over non-blank contexts only', () => {
    const s = computePageLinkStats('a', pages, links)
    expect(s.contextLinks).toBe(1)
    expect(s.contextShare).toBeCloseTo(1 / 4)
    expect(computePageLinkStats('lonely', pages, links).contextShare).toBe(0)
  })

  it('ignores links written by a trashed page', () => {
    expect(computePageLinkStats('c', pages, links).inDegree).toBe(0)
  })
})

describe('vault link stats', () => {
  const v = computeVaultLinkStats(pages, links)

  it('reports an orphan only with no incoming link and no parent page', () => {
    expect(v.orphans.map((o) => o.id)).toEqual(['c', 'lonely'])
    expect(v.orphans.some((o) => o.id === 'child')).toBe(false)
  })

  it('counts states, types and total links from live pages only', () => {
    expect(v.links).toBe(8)
    expect(v.byState).toEqual({ resolved: 6, trashed: 1, unresolved: 1 })
    expect(v.byType).toEqual({ link: 6, embed: 1, mention: 1 })
    expect(v.pages).toBe(5)
  })

  it('shows an empty state for a vault with no links', () => {
    expect(computeVaultLinkStats(pages, []).empty).toBe(true)
    expect(v.empty).toBe(false)
  })

  it('buckets degrees', () => {
    expect(bucketDegrees([0, 1, 2, 3, 5, 6, 10, 11, 40]).map((b) => b.pages)).toEqual([
      1, 1, 1, 2, 2, 2,
    ])
  })
})

describe('link health', () => {
  it('flags a hub above three times the median in-degree and states the threshold', () => {
    const ps = ['h', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'].map((id) =>
      page(id, id.toUpperCase()),
    )
    const ls: StatLink[] = []
    for (const s of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']) ls.push(link(s, 'h'))
    ls.push(link('h', 'p1'), link('p2', 'p1'), link('p3', 'p2'))
    const report = computeLinkHealth(ps, ls)
    // in-degrees with a backlink: h 7, p1 2, p2 1 -> median 2, threshold 6
    expect(report.thresholds.medianInDegree).toBe(2)
    expect(report.thresholds.hubAbove).toBe(6)
    expect(report.hubs.map((h) => h.pageId)).toEqual(['h'])
  })

  it('lists a page with more than 200 outgoing links and counts broken links per page', () => {
    const ps = [page('big', 'Big'), page('t', 'T')]
    const ls: StatLink[] = Array.from({ length: 201 }, () => link('big', 't'))
    ls.push(link('big', '', { unresolved: true }))
    const report = computeLinkHealth(ps, ls)
    expect(report.longLists).toEqual([{ pageId: 'big', title: 'Big', outLinks: 202 }])
    expect(report.unresolved).toEqual([{ pageId: 'big', title: 'Big', count: 1 }])
  })

  it('computes a median', () => {
    expect(median([])).toBe(0)
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 2, 3])).toBe(2.5)
  })
})

describe('backlink paging', () => {
  it('groups by source, keeps duplicates in the link count and the raw total', () => {
    const r = pageBacklinks('b', pages, links)
    expect(r.items.map((i) => [i.sourcePageId, i.links])).toEqual([
      ['a', 2],
      ['c', 1],
    ])
    expect(r.total).toBe(2)
    expect(r.rawTotal).toBe(3)
    expect(r.items[0]!.contexts).toEqual(['why'])
  })

  it('cuts at the page size, keeps the true total and pages by source title', () => {
    const ps = [page('t', 'Target')]
    const ls: StatLink[] = []
    for (let i = 0; i < 520; i++) {
      const id = `s${String(i).padStart(3, '0')}`
      ps.push(page(id, `Source ${id}`))
      ls.push(link(id, 't'))
    }
    const first = pageBacklinks('t', ps, ls)
    expect(first.items).toHaveLength(BACKLINK_PAGE_SIZE)
    expect(first.total).toBe(520)
    expect(first.next).not.toBeNull()
    const second = pageBacklinks('t', ps, ls, { cursor: first.next })
    expect(second.items).toHaveLength(20)
    expect(second.items[0]!.sourcePageId).toBe('s500')
    expect(second.next).toBeNull()
  })

  it('returns an empty list for a page nothing links to', () => {
    expect(pageBacklinks('lonely', pages, links)).toEqual({
      items: [],
      total: 0,
      rawTotal: 0,
      next: null,
    })
  })
})

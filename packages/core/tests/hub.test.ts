/**
 * Hub page rules (spec 05.34, KNW-481 and KNW-482).
 */
import { describe, expect, it } from 'vitest'
import {
  HUB_AUTO_MAX,
  HUB_CANDIDATE_PAGE_SIZE,
  autoSectionPages,
  canLinkHubTo,
  clearHubFlag,
  hubCandidates,
  hubCounts,
  hubsListing,
} from '../src/pages/hub'
import type { HubMemberPage, HubPage, HubSection } from '../src/pages/hub'

const hub = (id: string, links: string[], isHub = true): HubPage => ({
  id,
  isHub,
  sections: [{ id: `${id}-s1`, title: 'Notes', links }],
})

describe('canLinkHubTo', () => {
  it('refuses a hub linking to itself', () => {
    expect(canLinkHubTo('hub-1', 'hub-1')).toBe(false)
    expect(canLinkHubTo('hub-1', 'page-2')).toBe(true)
  })
})

describe('clearHubFlag', () => {
  it('turns the flag off and keeps the content', () => {
    const before = hub('hub-1', ['page-1', 'page-2'])
    const after = clearHubFlag(before)
    expect(after.isHub).toBe(false)
    expect(after.sections).toEqual(before.sections)
    expect(after.sections).not.toBe(before.sections)
  })
})

describe('hubsListing', () => {
  it('lists every hub that holds the page, so a page can be in several', () => {
    const hubs = [
      hub('hub-1', ['page-1']),
      hub('hub-2', ['page-1', 'page-3']),
      hub('hub-3', ['page-9']),
    ]
    expect(hubsListing('page-1', hubs)).toEqual(['hub-1', 'hub-2'])
    expect(hubsListing('page-3', hubs)).toEqual(['hub-2'])
    expect(hubsListing('page-4', hubs)).toEqual([])
  })

  it('ignores a page that is no longer flagged as a hub', () => {
    const hubs = [hub('hub-1', ['page-1'], false)]
    expect(hubsListing('page-1', hubs)).toEqual([])
  })

  it('keeps the constants where the spec puts them', () => {
    expect(HUB_AUTO_MAX).toBe(100)
    expect(HUB_CANDIDATE_PAGE_SIZE).toBe(20)
  })
})

const page = (
  id: string,
  title: string,
  updatedAt: string,
  extra: Partial<HubMemberPage> = {},
) => ({
  id,
  title,
  updatedAt,
  ...extra,
})

describe('autoSectionPages', () => {
  const auto = (sort: 'title' | 'updated'): HubSection => ({
    id: 's-auto',
    title: 'Recent',
    links: [],
    automatic: { query: 'tag:topic', sort },
  })

  it('sorts by title or by most recent edit', () => {
    const matches = [page('p2', 'Beta', '2026-01-02'), page('p1', 'Alpha', '2026-03-01')]
    expect(autoSectionPages(auto('title'), matches)).toEqual(['p1', 'p2'])
    expect(autoSectionPages(auto('updated'), matches)).toEqual(['p1', 'p2'])
    const other = [page('p3', 'Gamma', '2026-05-01'), page('p1', 'Alpha', '2026-03-01')]
    expect(autoSectionPages(auto('updated'), other)).toEqual(['p3', 'p1'])
  })

  it('caps the list at 100 pages', () => {
    const many = Array.from({ length: HUB_AUTO_MAX + 20 }, (_, i) =>
      page(`p${i}`, `t${String(i).padStart(3, '0')}`, '2026-01-01'),
    )
    expect(autoSectionPages(auto('title'), many)).toHaveLength(HUB_AUTO_MAX)
  })

  it('lists nothing for a section with no automatic part', () => {
    expect(
      autoSectionPages({ id: 's1', title: 'Notes', links: ['p1'] }, [page('p1', 'A', 'x')]),
    ).toEqual([])
  })
})

describe('hubCounts', () => {
  it('counts distinct pages across manual and automatic sections, and the sections', () => {
    const h: HubPage = {
      id: 'hub-1',
      isHub: true,
      sections: [
        { id: 's1', title: 'Notes', links: ['p1', 'p2'] },
        { id: 's2', title: 'Recent', links: [], automatic: { query: 'tag:x', sort: 'title' } },
      ],
    }
    const counts = hubCounts(h, { s2: [page('p2', 'B', 'x'), page('p3', 'C', 'x')] })
    expect(counts).toEqual({ pages: 3, sections: 2 })
  })
})

describe('hubCandidates', () => {
  const h: HubPage = {
    id: 'hub-1',
    isHub: true,
    sections: [{ id: 's1', title: 'Notes', links: ['p1'] }],
  }
  const pool = [
    page('p1', 'Already', 'x'),
    page('p2', 'Beta', 'x'),
    page('p3', 'Archived', 'x', { archived: true }),
    page('p4', 'Hidden', 'x', { readable: false }),
    page('p5', 'Alpha', 'x'),
  ]

  it('drops listed, archived and unreadable pages and sorts by title', () => {
    const out = hubCandidates(h, pool)
    expect(out.items.map((p) => p.id)).toEqual(['p5', 'p2'])
    expect(out.nextOffset).toBeNull()
  })

  it('pages twenty at a time and reports the next offset', () => {
    const many = Array.from({ length: HUB_CANDIDATE_PAGE_SIZE + 5 }, (_, i) =>
      page(`q${String(i).padStart(2, '0')}`, `T${String(i).padStart(2, '0')}`, 'x'),
    )
    const first = hubCandidates(h, many)
    expect(first.items).toHaveLength(HUB_CANDIDATE_PAGE_SIZE)
    expect(first.nextOffset).toBe(HUB_CANDIDATE_PAGE_SIZE)
    const second = hubCandidates(h, many, [], first.nextOffset ?? 0)
    expect(second.items).toHaveLength(5)
    expect(second.nextOffset).toBeNull()
  })
})

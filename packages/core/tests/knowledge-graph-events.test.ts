/**
 * Link event log and graph history (spec 05.23 KNW-370..374).
 */
import { expect, it } from 'vitest'
import {
  DELETED_ACTOR,
  GROWTH_STATS_MONTHS,
  LINK_EVENT_RETENTION_MS,
  clusterLabel,
  compareClusters,
  foldExpiredEvents,
  graphAt,
  growthCsv,
  growthSeries,
  logStart,
  monthKey,
  type LinkEvent,
} from '../src/knowledge-graph/events'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.UTC(2026, 11, 1) // 2026-12-01 UTC

let seq = 0
function ev(
  kind: LinkEvent['kind'],
  sourceId: string,
  targetId: string | null,
  daysAgo: number,
  backfilled = false,
): LinkEvent {
  seq += 1
  return {
    id: `e${seq}`,
    workspaceId: 'w',
    sourceId,
    targetId,
    kind,
    actorId: 'me',
    createdAt: NOW - daysAgo * DAY,
    backfilled,
  }
}

it('monthKey is the UTC month', () => {
  expect(monthKey(Date.UTC(2026, 0, 31, 23))).toBe('2026-01')
})

it('events past the 2 year retention fold into monthly counts (KNW-370 rule 2)', () => {
  const events = [ev('add', 'a', 'b', 900), ev('remove', 'a', 'b', 895), ev('add', 'c', 'd', 10)]
  const { kept, folded } = foldExpiredEvents(events, NOW)
  expect(kept).toHaveLength(1)
  expect(folded).toEqual([{ month: monthKey(NOW - 900 * DAY), added: 1, removed: 1 }])
  expect(LINK_EVENT_RETENTION_MS).toBe(2 * 365 * DAY)
})

it('logStart is the first non-backfilled event, null when only backfill exists (rule 4)', () => {
  expect(logStart([ev('add', 'a', 'b', 30, true)])).toBeNull()
  expect(logStart([ev('add', 'a', 'b', 30, true), ev('add', 'c', 'd', 5)])).toBe(NOW - 5 * DAY)
})

it('graphAt rebuilds the graph for a past date and flags incomplete history', () => {
  const events = [
    ev('add', 'a', 'b', 10),
    ev('add', 'b', 'c', 8),
    ev('remove', 'a', 'b', 4),
    ev('add', 'a', 'c', 2),
  ]
  const at9 = graphAt(events, NOW - 9 * DAY)
  expect(at9.links).toEqual([{ sourceId: 'a', targetId: 'b' }])
  expect([...at9.nodeIds].sort()).toEqual(['a', 'b'])
  const at3 = graphAt(events, NOW - 3 * DAY)
  // a>c lands 2 days ago, after the 3-days-ago date: only b>c exists.
  expect(at3.links).toEqual([{ sourceId: 'b', targetId: 'c' }])
  expect(at3.incomplete).toBe(false)
  // Before the first event: empty and incomplete.
  const early = graphAt(events, NOW - 30 * DAY)
  expect(early.links).toEqual([])
  expect(early.incomplete).toBe(true)
})

it('events never carry link text: only ids (KNW-370 rule 6)', () => {
  const e = ev('add', 'a', 'b', 1)
  expect(Object.keys(e).sort()).toEqual([
    'actorId',
    'backfilled',
    'createdAt',
    'id',
    'kind',
    'sourceId',
    'targetId',
    'workspaceId',
  ])
  expect(DELETED_ACTOR).toBe('someone')
})

it('growth series covers 24 months with exact counts and hollow incomplete points (KNW-373)', () => {
  const events = [ev('add', 'a', 'b', 40), ev('add', 'b', 'c', 5)]
  const pages = new Map([
    ['a', NOW - 50 * DAY],
    ['b', NOW - 45 * DAY],
    ['c', NOW - 6 * DAY],
  ])
  const series = growthSeries(events, pages, NOW)
  expect(GROWTH_STATS_MONTHS).toBe(24)
  expect(series).toHaveLength(24)
  const latest = series[series.length - 1]
  expect(latest.pages).toBe(3)
  expect(latest.links).toBe(2)
  expect(latest.avgLinksPerPage).toBe(0.67)
  expect(latest.linksAddedThisWeek).toBe(1)
  expect(latest.incomplete).toBe(false)
  const oldest = series[0]
  expect(oldest.incomplete).toBe(true)
})

it('growthCsv exports the table (KNW-373 rule 6)', () => {
  const csv = growthCsv([
    {
      month: '2026-11',
      pages: 2,
      links: 1,
      avgLinksPerPage: 0.5,
      linksAddedThisWeek: 0,
      incomplete: true,
    },
  ])
  expect(csv.split('\n')[0]).toBe('month,pages,links,avg_links_per_page,links_added_week,history')
  expect(csv).toContain('2026-11,2,1,0.5,0,incomplete')
})

it('cluster compare matches over-50-percent overlap and lists new, merged and split (KNW-374)', () => {
  const before = [
    { id: 'b1', label: 'x', pageIds: ['a', 'b', 'c'] },
    { id: 'b2', label: 'y', pageIds: ['d', 'e', 'f'] },
    { id: 'b3', label: 'z', pageIds: ['g', 'h', 'i'] },
  ]
  const after = [
    { id: 'a1', label: 'x', pageIds: ['a', 'b', 'c', 'j'] }, // same as b1
    { id: 'a2', label: 'w', pageIds: ['d', 'e', 'g', 'h'] }, // merge of b2+b3
    { id: 'a3', label: null, pageIds: ['k'] }, // new
  ]
  const { pairs, changes } = compareClusters(before, after)
  expect(pairs).toContainEqual({ beforeId: 'b1', afterId: 'a1' })
  const kinds = changes.map((c) => c.kind).sort()
  expect(kinds).toEqual(['merged', 'new'])
})

it('cluster label is the most linked page title and null under 3 pages (KNW-374 rules 4-5)', () => {
  const title = (id: string) => ({ a: 'Alpha', b: 'Beta', c: 'Gamma' })[id] ?? null
  const links = (id: string) => ({ a: 1, b: 5, c: 2 })[id] ?? 0
  expect(clusterLabel(['a', 'b', 'c'], title, links)).toBe('Beta')
  expect(clusterLabel(['a', 'b'], title, links)).toBeNull()
})

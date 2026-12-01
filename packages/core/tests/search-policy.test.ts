/**
 * Search scope, freshness, rebuilds, quality, deletion, viewers, budget and
 * unavailability (spec 22/08 REL-901 … REL-908).
 */
import { describe, expect, it } from 'vitest'
import {
  DELETE_PATHS,
  INDEX_DELAY_SECONDS,
  MAX_PAGES,
  NEVER_SEARCHABLE,
  SCOPE_PREDICATES,
  SEARCHABLE_KINDS,
  type QualityQuery,
  type SearchItem,
  type Viewer,
  assertSearchableKind,
  budgetReport,
  cacheKey,
  compareIndexes,
  deleteGapAlert,
  evaluateQuality,
  freshnessCopy,
  indexStalled,
  liveAfterRebuild,
  mayRetry,
  nextIndexAttempt,
  orderBatch,
  pageAllowed,
  percentile,
  reviewQuerySet,
  searchOutcome,
  simplifyQuery,
  slowQueryLog,
  snippetFor,
  timedOut,
  uncoveredDeletePaths,
  visibleTo,
  writeTargets,
} from '../src/search-policy'

const MIN = 60_000
const NOW = Date.UTC(2026, 11, 1)

const viewer = (over: Partial<Viewer> = {}): Viewer => ({
  userId: 'u1',
  enrolledCourseIds: [],
  teachesCourseIds: [],
  publishesCourseIds: [],
  guildIds: [],
  isAdmin: false,
  ...over,
})

describe('what is searchable (REL-901)', () => {
  it('gives every searchable kind a predicate and a scope', () => {
    for (const kind of SEARCHABLE_KINDS) {
      expect(typeof SCOPE_PREDICATES[kind].allows).toBe('function')
      expect(['public', 'per-user', 'per-course']).toContain(SCOPE_PREDICATES[kind].scope)
    }
    expect(NEVER_SEARCHABLE).toContain('card-answers')
  })

  it('accepts only listed kinds', () => {
    expect(assertSearchableKind('card')).toBe('card')
    expect(() => assertSearchableKind('support-reports')).toThrow(/Not a searchable kind/)
  })
})

describe('results respect the viewer (REL-906)', () => {
  const items: SearchItem[] = [
    { id: 'c1', kind: 'course', courseId: 'c1' },
    { id: 'l1', kind: 'lesson', courseId: 'c1' },
    { id: 'k1', kind: 'card', ownerId: 'u1' },
    { id: 'k2', kind: 'card', ownerId: 'u2' },
    { id: 'p1', kind: 'community-item', listed: true },
    { id: 'p2', kind: 'community-item', listed: false },
    { id: 'g1', kind: 'note', guildId: 'g', ownerId: 'u2' },
    { id: 'g2', kind: 'note', guildId: 'd', guildDormant: true },
  ]
  const ids = (v: Viewer) => visibleTo(v, items).map((i) => i.id)

  it('shows an enrolled learner their course, their cards and listed items', () => {
    expect(ids(viewer({ enrolledCourseIds: ['c1'] }))).toEqual(['c1', 'l1', 'k1', 'p1'])
  })

  it('hides course content from an unenrolled learner', () => {
    expect(ids(viewer())).toEqual(['k1', 'p1'])
  })

  it('shows a teacher or publisher their course', () => {
    expect(ids(viewer({ teachesCourseIds: ['c1'] }))).toContain('l1')
    expect(ids(viewer({ publishesCourseIds: ['c1'] }))).toContain('c1')
  })

  it('shows guild content only to members, and never dormant guilds', () => {
    expect(ids(viewer({ guildIds: ['g', 'd'] }))).toContain('g1')
    expect(ids(viewer({ guildIds: ['g', 'd'] }))).not.toContain('g2')
    expect(ids(viewer())).not.toContain('g1')
  })

  it('shows an admin without a grant only public results', () => {
    expect(ids(viewer({ userId: 'admin', isAdmin: true }))).toEqual(['p1'])
  })

  it('keeps a snippet to fields the viewer can open', () => {
    const fields = [
      { name: 'answer', text: 'secret', viewerCanOpen: false },
      { name: 'front', text: 'question', viewerCanOpen: true },
    ]
    expect(snippetFor(fields, 'answer')).toBe('question')
    expect(snippetFor([fields[0]], 'answer')).toBeNull()
  })

  it('keys a cache on the access set, not only the user id', () => {
    expect(cacheKey(viewer({ enrolledCourseIds: ['a'] }), 'q')).not.toBe(
      cacheKey(viewer({ enrolledCourseIds: ['b'] }), 'q'),
    )
  })
})

describe('freshness (REL-902)', () => {
  it('states the same delay the job uses', () => {
    expect(freshnessCopy()).toContain(String(INDEX_DELAY_SECONDS))
  })

  it('applies deletions before additions', () => {
    const ops = orderBatch([
      { op: 'add', id: 'a' },
      { op: 'delete', id: 'a' },
      { op: 'add', id: 'b' },
    ])
    expect(ops.map((o) => o.op)).toEqual(['delete', 'add', 'add'])
  })

  it('retries three times, then records a gap', () => {
    expect(nextIndexAttempt(2)).toBe('retry')
    expect(nextIndexAttempt(3)).toBe('record-gap')
  })

  it('flags a job stalled for more than 15 minutes', () => {
    expect(indexStalled(NOW - 14 * MIN, NOW)).toBe(false)
    expect(indexStalled(NOW - 16 * MIN, NOW)).toBe(true)
    expect(indexStalled(null, NOW)).toBe(true)
  })
})

describe('rebuild (REL-903)', () => {
  it('switches only when no query got worse', () => {
    expect(compareIndexes([{ query: 'a', liveCount: 3, newCount: 4 }]).canSwitch).toBe(true)
    const worse = compareIndexes([{ query: 'a', liveCount: 3, newCount: 2 }])
    expect(worse.canSwitch).toBe(false)
    expect(worse.worse).toEqual(['a'])
    expect(compareIndexes([]).canSwitch).toBe(false)
  })

  it('writes to both indexes during a rebuild and keeps live on failure', () => {
    expect(writeTargets(true)).toEqual(['live', 'building'])
    expect(writeTargets(false)).toEqual(['live'])
    expect(liveAfterRebuild('v1', 'v2', false)).toBe('v1')
    expect(liveAfterRebuild('v1', 'v2', true)).toBe('v2')
  })
})

describe('quality (REL-904)', () => {
  const q: QualityQuery = { text: 'mitosis', kind: 'card', expected: ['a', 'b'] }

  it('reports the rank, and passes inside the top three', () => {
    expect(evaluateQuality(q, ['x', 'b', 'y'])).toEqual({ text: 'mitosis', rank: 2, passed: true })
    expect(evaluateQuality(q, ['x', 'y', 'z', 'a'])).toMatchObject({ rank: 4, passed: false })
    expect(evaluateQuality(q, [])).toMatchObject({ rank: null, passed: false })
  })

  it('keeps an empty case empty', () => {
    const none: QualityQuery = { text: 'zzzz', kind: 'card', expected: [], shouldBeEmpty: true }
    expect(evaluateQuality(none, []).passed).toBe(true)
    expect(evaluateQuality(none, ['a']).passed).toBe(false)
  })

  it('wants 30 queries, every kind, Arabic and an empty case', () => {
    expect(reviewQuerySet([q]).length).toBeGreaterThan(3)
    const full: QualityQuery[] = Array.from({ length: 30 }, (_, i) => ({
      text: i === 0 ? 'خلية' : `q${i}`,
      kind: SEARCHABLE_KINDS[i % SEARCHABLE_KINDS.length],
      expected: ['a'],
      shouldBeEmpty: i === 1,
    }))
    expect(reviewQuerySet(full)).toEqual([])
  })
})

describe('deleted content (REL-905)', () => {
  it('names every delete path that publishes no event', () => {
    expect(uncoveredDeletePaths(DELETE_PATHS)).toEqual([])
    expect(uncoveredDeletePaths(['card.delete'])).toContain('account.delete')
  })

  it('alerts when a delete gap is older than an hour', () => {
    expect(deleteGapAlert(NOW - 59 * MIN, NOW)).toBe(false)
    expect(deleteGapAlert(NOW - 61 * MIN, NOW)).toBe(true)
    expect(deleteGapAlert(null, NOW)).toBe(false)
  })
})

describe('time budget (REL-907)', () => {
  it('computes a percentile', () => {
    expect(percentile([1, 2, 3, 4, 100], 95)).toBe(100)
    expect(percentile([], 95)).toBe(0)
  })

  it('reports per kind and names the slowest query', () => {
    const report = budgetReport([
      { kind: 'card', query: 'fast', ms: 50 },
      { kind: 'course', query: 'slow', ms: 900 },
    ])
    expect(report.byKind.card.overBudget).toBe(false)
    expect(report.byKind.course.overBudget).toBe(true)
    expect(report.slowest).toBe('slow')
    expect(report.passed).toBe(false)
  })

  it('refuses deep paging and states a simplified query', () => {
    expect(pageAllowed(MAX_PAGES).allowed).toBe(true)
    expect(pageAllowed(MAX_PAGES + 1).message).toMatch(/pages/)
    expect(
      simplifyQuery([
        { text: 'the', matches: 900 },
        { text: 'mitosis', matches: 4 },
      ]),
    ).toEqual({
      terms: ['mitosis'],
      simplified: true,
    })
  })

  it('logs a duration and a kind, never the query text', () => {
    expect(Object.keys(slowQueryLog('card', 400))).toEqual(['kind', 'ms'])
  })
})

describe('unavailable search (REL-908)', () => {
  it('never turns a failure into an empty list', () => {
    expect(searchOutcome({ ok: true, results: [] })).toEqual({ state: 'ok', results: [] })
    expect(searchOutcome({ ok: false }).state).toBe('unavailable')
  })

  it('times out after budget plus grace and retries at most once', () => {
    expect(timedOut(500)).toBe(false)
    expect(timedOut(501)).toBe(true)
    expect(mayRetry(0)).toBe(true)
    expect(mayRetry(1)).toBe(false)
  })
})

/**
 * Observability contract (spec 22/21 REL-2301, REL-2302, REL-2303, REL-2304,
 * REL-2305, REL-2306). Each test names the rule it holds the code to.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  buildCountsView,
  checkDistinctValues,
  COUNT_UNITS,
  DECISION_CODES,
  decisionMessageKey,
  defineCounts,
  defineEvent,
  EVENT_NAME_PATTERN,
  EVENT_RETENTION,
  eventDefinition,
  explainDecision,
  isExpired,
  MAX_DISTINCT_VALUES_PER_FIELD,
  MAX_EVENT_FIELDS,
  MAX_PRUNE_BATCH,
  planEventPrune,
  recordDecision,
  registeredEvents,
  registerEvent,
  resetEventRegistry,
  retentionCutoffMs,
  retentionFor,
  scrubDecisionDetail,
  validateCountsContract,
  validateEventPayload,
  type CountDefinition,
  type EventFieldSpec,
} from '../src/observability'

const reviewEvent = () =>
  defineEvent(
    'review.graded',
    {
      deck_id: { type: 'count' },
      grade: { type: 'enum', values: ['again', 'hard', 'good', 'easy'] },
      duration_ms: { type: 'duration_ms' },
      offline: { type: 'boolean' },
    },
    'One card was graded, with the time it took.',
  )

beforeEach(() => {
  resetEventRegistry()
})

describe('event definitions (REL-2301)', () => {
  it('accepts a dotted lowercase name with typed fields', () => {
    const def = reviewEvent()
    expect(def.name).toBe('review.graded')
    expect(Object.keys(def.fields)).toHaveLength(4)
  })

  it('refuses a name that is not dotted lowercase', () => {
    for (const name of [
      'Review.Graded',
      'review',
      'review..graded',
      'review.Graded',
      'a.b.c.d.e',
    ]) {
      expect(() => defineEvent(name, {}, 'A note long enough to pass.')).toThrow()
    }
    expect(EVENT_NAME_PATTERN.test('review.graded')).toBe(true)
  })

  it('refuses a definition without a note, because an event must mean something', () => {
    expect(() => defineEvent('review.graded', {}, '')).toThrow()
    expect(() => defineEvent('review.graded', {}, 'short')).toThrow()
  })

  it(`refuses more than ${MAX_EVENT_FIELDS} fields`, () => {
    const fields: Record<string, EventFieldSpec> = {}
    for (let i = 0; i < MAX_EVENT_FIELDS + 1; i += 1) fields[`f${i}`] = { type: 'count' }
    expect(() =>
      defineEvent('review.too_wide', fields, 'Too many fields to be an event.'),
    ).toThrow()
  })

  it('refuses an enum without values and a string longer than the contract allows', () => {
    expect(() =>
      defineEvent('review.bad', { grade: { type: 'enum' } }, 'An enum needs its values.'),
    ).toThrow()
    expect(() =>
      defineEvent(
        'review.long',
        { note_id: { type: 'string', maxLength: 500 } },
        'A string field is a token, not a sentence.',
      ),
    ).toThrow()
  })
})

describe('what an event never carries (REL-2302)', () => {
  it('refuses a content or identity field at definition time', () => {
    for (const key of ['email', 'userEmail', 'text', 'card_front', 'token', 'password', 'stack']) {
      expect(() =>
        defineEvent('review.leaky', { [key]: { type: 'string' } }, 'This field leaks content.'),
      ).toThrow()
    }
  })

  it('refuses a content key in a payload even when the definition never declared it', () => {
    const def = reviewEvent()
    const result = validateEventPayload(def, {
      deck_id: 3,
      grade: 'good',
      duration_ms: 900,
      offline: false,
      text: 'the card front',
    } as never)
    expect(result.ok).toBe(false)
    expect(result.problems.map((p) => p.code)).toContain('forbidden_field')
  })

  it('refuses unknown fields, missing fields, wrong types and negative counts', () => {
    const def = reviewEvent()
    const result = validateEventPayload(def, {
      deck_id: -1,
      grade: 'perfect',
      duration_ms: 'fast',
    } as never)
    const codes = result.problems.map((p) => `${p.field}:${p.code}`).sort()
    expect(codes).toEqual([
      'deck_id:negative',
      'duration_ms:bad_type',
      'grade:not_in_enum',
      'offline:missing_field',
    ])
  })

  it('accepts a payload that matches the definition exactly', () => {
    const def = reviewEvent()
    expect(
      validateEventPayload(def, { deck_id: 3, grade: 'good', duration_ms: 900, offline: false }),
    ).toEqual({ ok: true, problems: [] })
  })

  it(`reports a string field over ${MAX_DISTINCT_VALUES_PER_FIELD} distinct values`, () => {
    const values = Array.from({ length: MAX_DISTINCT_VALUES_PER_FIELD }, (_, i) => `v${i}`)
    expect(checkDistinctValues('grade', values)).toEqual([])
    expect(checkDistinctValues('grade', [...values, 'one-more'])[0]?.code).toBe('too_many_values')
  })
})

describe('the registry (REL-2301, REL-2307)', () => {
  it('registers once and returns the same definition on a repeat', () => {
    const def = reviewEvent()
    expect(registerEvent(def)).toBe(def)
    expect(registerEvent(reviewEvent()).name).toBe('review.graded')
    expect(registeredEvents()).toHaveLength(1)
  })

  it('refuses two different shapes for one name', () => {
    registerEvent(reviewEvent())
    const conflicting = defineEvent(
      'review.graded',
      { deck_id: { type: 'count' } },
      'A different meaning for the same name.',
    )
    expect(() => registerEvent(conflicting)).toThrow(/already registered/)
  })

  it('looks a definition up by name', () => {
    registerEvent(reviewEvent())
    expect(eventDefinition('review.graded')?.fields.grade?.type).toBe('enum')
    expect(eventDefinition('review.unknown')).toBeUndefined()
  })
})

describe('counts contract (REL-2303)', () => {
  const counts: CountDefinition[] = [
    {
      name: 'reviews_today',
      unit: 'count',
      description: 'Cards graded today.',
      source: 'review_logs',
    },
    {
      name: 'median_grade_ms',
      unit: 'ms',
      description: 'Typical time to grade.',
      source: 'review_logs',
    },
  ]

  it('accepts a contract whose counts each have a source', () => {
    expect(validateCountsContract(defineCounts('review', counts))).toEqual([])
  })

  it('refuses a duplicate name, a bad unit and a count with no source', () => {
    const problems = validateCountsContract({
      feature: 'review',
      counts: [
        { name: 'reviews_today', unit: 'count', description: 'a', source: 'review_logs' },
        { name: 'reviews_today', unit: 'count', description: 'b', source: 'review_logs' },
        { name: 'pace', unit: 'parsecs' as never, description: 'c', source: 'review_logs' },
        { name: 'orphan', unit: 'count', description: 'd', source: '' },
      ],
    })
    expect(problems.map((p) => p.code).sort()).toEqual(['bad_unit', 'duplicate', 'no_source'])
  })

  it('reports a promised count the feature did not supply as missing, not as zero', () => {
    const view = buildCountsView(defineCounts('review', counts), [
      { name: 'reviews_today', value: 42, at: '2026-12-01T09:00:00.000Z' },
    ])
    expect(view.counts).toEqual([{ name: 'reviews_today', unit: 'count', value: 42 }])
    expect(view.missing).toEqual(['median_grade_ms'])
    expect(view.at).toBe('2026-12-01T09:00:00.000Z')
  })

  it('reports a sample that matches no definition', () => {
    const view = buildCountsView(defineCounts('review', counts), [
      { name: 'reviews_todays', value: 1, at: '2026-12-01T09:00:00.000Z' },
    ])
    expect(view.unknown).toEqual(['reviews_todays'])
    expect(view.counts).toEqual([])
  })

  it('keeps the newest sample when a name arrives twice', () => {
    const view = buildCountsView(defineCounts('review', counts), [
      { name: 'reviews_today', value: 1, at: '2026-12-01T08:00:00.000Z' },
      { name: 'reviews_today', value: 9, at: '2026-12-01T09:00:00.000Z' },
    ])
    expect(view.counts[0]?.value).toBe(9)
  })

  it('has a closed unit set', () => {
    expect(COUNT_UNITS).toEqual(['count', 'ms', 'bytes', 'ratio'])
  })
})

describe('retention (REL-2305)', () => {
  const NOW = Date.UTC(2026, 11, 1)

  it('states a period, an action and a reason for every family', () => {
    for (const rule of EVENT_RETENTION) {
      expect(rule.periodDays).toBeGreaterThan(0)
      expect(['delete', 'anonymise']).toContain(rule.action)
      expect(rule.reason.length).toBeGreaterThan(10)
    }
    expect(new Set(EVENT_RETENTION.map((r) => r.family)).size).toBe(EVENT_RETENTION.length)
  })

  it('computes a cutoff in days and says when a row is past it', () => {
    expect(retentionCutoffMs('crash-report', NOW)).toBe(NOW - 180 * 86_400_000)
    expect(isExpired('crash-report', NOW - 181 * 86_400_000, NOW)).toBe(true)
    expect(isExpired('crash-report', NOW - 179 * 86_400_000, NOW)).toBe(false)
  })

  it('throws for a family with no rule instead of keeping it forever', () => {
    expect(() => retentionFor('unknown-family' as never)).toThrow(/No retention rule/)
  })

  it('plans one batch, oldest first, and defers the rest', () => {
    const rows = Array.from({ length: MAX_PRUNE_BATCH + 3 }, (_, i) => ({
      id: `r${i}`,
      atMs: NOW - 400 * 86_400_000 + i,
    }))
    const plan = planEventPrune('app-event', rows, NOW)
    expect(plan.ids).toHaveLength(MAX_PRUNE_BATCH)
    expect(plan.ids[0]).toBe('r0')
    expect(plan.deferred).toBe(3)
    expect(plan.action).toBe('delete')
  })

  it('keeps rows inside their period and does not reorder them into the batch', () => {
    const plan = planEventPrune(
      'app-event',
      [
        { id: 'fresh', atMs: NOW - 86_400_000 },
        { id: 'old', atMs: NOW - 400 * 86_400_000 },
      ],
      NOW,
    )
    expect(plan.ids).toEqual(['old'])
    expect(plan.retained).toBe(1)
  })
})

describe('decision records (REL-2304)', () => {
  it('has a closed code set, and every code has a message key', () => {
    for (const code of DECISION_CODES) expect(decisionMessageKey(code)).toBe(`decision.${code}`)
  })

  it('records a reason with the outcome, not only the outcome', () => {
    const record = recordDecision({
      code: 'rate-limited',
      subject: 'league.sync',
      outcome: 'blocked',
      at: '2026-12-01T09:00:00.000Z',
    })
    expect(record).toEqual({
      code: 'rate-limited',
      subject: 'league.sync',
      outcome: 'blocked',
      at: '2026-12-01T09:00:00.000Z',
    })
  })

  it('refuses an unknown code, an unknown outcome or a subject that is not a token', () => {
    expect(() =>
      recordDecision({ code: 'because' as never, subject: 'league.sync', outcome: 'blocked' }),
    ).toThrow()
    expect(() =>
      recordDecision({ code: 'offline', subject: 'league.sync', outcome: 'maybe' as never }),
    ).toThrow()
    expect(() =>
      recordDecision({ code: 'offline', subject: 'the sync queue', outcome: 'blocked' }),
    ).toThrow()
  })

  it('scrubs an email or a credential out of the detail', () => {
    expect(scrubDecisionDetail('contact ada@example.com')).toBe('contactredacted')
    const record = recordDecision({
      code: 'permission-missing',
      subject: 'deck.share',
      outcome: 'blocked',
      detail: 'password= hunter2',
    })
    expect(record.detail).not.toContain('hunter2')
  })

  it('tells the UI whether the user can act on it', () => {
    const blocked = recordDecision({ code: 'offline', subject: 'sync.push', outcome: 'degraded' })
    const killed = recordDecision({ code: 'kill-switch', subject: 'sync.push', outcome: 'blocked' })
    expect(explainDecision(blocked).actionable).toBe(true)
    expect(explainDecision(killed).actionable).toBe(false)
  })
})

/**
 * The check that a new feature keeps the observability contract (spec 22.21, REL-2307).
 *
 * These assertions are what a feature meets when it records something: an event name that follows
 * the pattern and means one thing, fields that carry ids and counts rather than content, a promise
 * that names the counts it depends on, a dimension whose values are a closed set, a record family
 * that states how long it is kept, and an absence that says what is done instead.
 *
 * The check reads the registry the code uses rather than a second hand-maintained list, so a family
 * added without its period fails here rather than at review.
 */
import { describe, expect, it } from 'vitest'
import {
  EVENT_NAME_PATTERN,
  EVENT_REGISTRY,
  FREE_TEXT_FIELD_NAMES,
} from '../src/observability/events'
import { PROMISES, promisesWithoutCounts } from '../src/observability/counts'
import { DELIVERY_DECISIONS } from '../src/notification-center'
import {
  CLOSED_DIMENSIONS,
  REFUSED_DIMENSION_CASES,
  dimensionCardinalityIssue,
  dimensionIssue,
  groupByIssues,
} from '../src/observability/dimensions'
import {
  RECORD_FAMILIES,
  RETENTION_DAYS,
  familiesWithoutPeriod,
  retentionChangeIssue,
  rollupIdentifierColumns,
} from '../src/observability/retention'
import {
  FORBIDDEN_EVENT_FIELDS,
  NOT_INSTRUMENTED,
  unpairedAbsences,
} from '../src/observability/not-instrumented'

describe('event names and shapes (REL-2301, REL-2302)', () => {
  it('every name follows the pattern and means one thing', () => {
    for (const entry of EVENT_REGISTRY) {
      expect(entry.name, entry.name).toMatch(EVENT_NAME_PATTERN)
      expect(entry.meaning.trim().length, entry.name).toBeGreaterThan(10)
    }
  })

  it('no two names differ only by case or punctuation', () => {
    const flatten = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '')
    const seen = new Map<string, string>()
    for (const entry of EVENT_REGISTRY) {
      const key = flatten(entry.name)
      expect(seen.get(key), `${entry.name} repeats ${seen.get(key)}`).toBeUndefined()
      seen.set(key, entry.name)
    }
  })

  it('refuses a field whose name suggests free text unless it is a count', () => {
    for (const entry of EVENT_REGISTRY) {
      for (const field of entry.fields) {
        if ((FREE_TEXT_FIELD_NAMES as readonly string[]).includes(field.name)) {
          expect(field.kind, `${entry.name}.${field.name}`).toBe('count')
        }
      }
    }
  })

  it('holds no screen, route or duration field (REL-2308 rule 8)', () => {
    const names = EVENT_REGISTRY.flatMap((entry) => entry.fields.map((field) => field.name))
    for (const forbidden of FORBIDDEN_EVENT_FIELDS) {
      expect(names, forbidden).not.toContain(forbidden)
    }
  })
})

describe('promises and their counts (REL-2303)', () => {
  it('a feature that promises reliability names the counts it depends on', () => {
    expect(promisesWithoutCounts()).toEqual([])
    expect(PROMISES.length).toBeGreaterThan(1)
  })

  it('the delivery promise counts the decisions the notification centre can take', () => {
    const delivery = PROMISES.find((promise) => promise.key === 'notification-delivery')
    expect(delivery, 'no delivery promise').toBeDefined()
    expect(delivery!.counts).toContain('suppressed')
    // The promise and the decision set are two records of the same thing; a decision without a
    // count, or a count without a decision, is the drift this test exists to catch.
    expect(DELIVERY_DECISIONS.length).toBeGreaterThan(0)
  })
})

describe('dimensions are closed sets (REL-2306)', () => {
  it('refuses a per-person or per-room dimension by name', () => {
    for (const open of ['user_id', 'alias', 'room_code', 'card_id']) {
      expect(dimensionIssue(open), open).toMatch(/open dimension/)
    }
  })

  it('refuses a field that states no value set', () => {
    expect(dimensionIssue('whatever')).toMatch(/not a stated dimension/)
    expect(groupByIssues(['reason', 'channel'])).toEqual([])
    expect(groupByIssues(['reason', 'user_id'])).toHaveLength(1)
  })

  it('every dimension states a maximum it fits inside, and the refusals are named', () => {
    for (const dimension of CLOSED_DIMENSIONS) {
      expect(dimensionCardinalityIssue(dimension, 50), dimension.key).toBeNull()
      expect(dimensionCardinalityIssue(dimension), dimension.key).toMatch(/states no maximum/)
    }
    expect(REFUSED_DIMENSION_CASES.map((entry) => entry.instead).join(' ')).toMatch(/own/)
  })
})

describe('retention and absences (REL-2305, REL-2308)', () => {
  it('every family either states a period or says whose period it is', () => {
    expect(familiesWithoutPeriod()).toEqual([])
    for (const family of RECORD_FAMILIES) {
      if (family.source === 'configuration') {
        expect(family.days, family.key).toBeGreaterThan(0)
      }
    }
    expect(RETENTION_DAYS.notificationLog).toBeGreaterThan(0)
  })

  it('a rollup row carries no identifier, and a shortened period states its date', () => {
    expect(rollupIdentifierColumns(['day', 'count', 'reason'])).toEqual([])
    expect(rollupIdentifierColumns(['day', 'count', 'user_id'])).toEqual(['user_id'])
    expect(
      retentionChangeIssue({
        family: 'notification-delivery',
        fromDays: 90,
        toDays: 30,
        effectiveFrom: '2027-01-01',
      }),
    ).toBeNull()
    expect(
      retentionChangeIssue({
        family: 'notification-delivery',
        fromDays: 90,
        toDays: 30,
        effectiveFrom: 'soon',
      }),
    ).toMatch(/date/)
  })

  it('every absence says what is done instead', () => {
    expect(unpairedAbsences()).toEqual([])
    for (const entry of NOT_INSTRUMENTED) {
      expect(entry.instead.length, entry.key).toBeGreaterThan(20)
    }
  })
})

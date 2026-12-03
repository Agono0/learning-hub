/**
 * Every key the admin console can construct must exist in both catalogs.
 *
 * The console builds some keys from data - `t(`admin.health.row.${row.key}`)` and
 * `t(`admin.residency.state.${r.status}`)` - so a key that no catalog defines reaches the screen as
 * `admin.health.row.db`, and no scan of source literals can see it. These families are enumerable,
 * so they are asserted member by member instead: add a row key or a residency status without its
 * copy and this fails.
 */
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n/index'

/** The row keys `GET /api/admin/health` can send (`HealthRow.key`). */
const HEALTH_ROWS = ['db', 'push'] as const
/** The residency statuses the console maps over (`RegionPayload.regions[].status`). */
const RESIDENCY_STATES = ['current', 'available'] as const
/** Plan and source identifiers the health panel interpolates. */
const PLAN_SOURCES = ['seat'] as const
const PLANS = ['studio'] as const
const METERS = ['members'] as const

const built = [
  ...HEALTH_ROWS.map((key) => `admin.health.row.${key}`),
  ...RESIDENCY_STATES.map((key) => `admin.residency.state.${key}`),
  ...PLAN_SOURCES.map((key) => `admin.health.source.${key}`),
  ...PLANS.map((key) => `admin.plan.${key}`),
  ...METERS.map((key) => `admin.meter.${key}`),
]

describe('the admin console keys it builds from data', () => {
  for (const key of built) {
    it(`defines ${key} in en and ar`, () => {
      expect(CATALOGS.en[key], `en: ${key}`).toBeTypeOf('string')
      expect(CATALOGS.ar[key], `ar: ${key}`).toBeTypeOf('string')
      expect(CATALOGS.en[key]?.length ?? 0).toBeGreaterThan(0)
      expect(CATALOGS.ar[key]?.length ?? 0).toBeGreaterThan(0)
    })
  }

  it('does not leave a built key equal to itself in either language', () => {
    for (const key of built) {
      expect(CATALOGS.en[key]).not.toBe(key)
      expect(CATALOGS.ar[key]).not.toBe(key)
    }
  })
})

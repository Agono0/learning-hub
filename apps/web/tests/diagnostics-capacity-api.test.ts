/**
 * The capacity console reads a written measurement and never takes one in a request (REL-1101 rule 6),
 * and it says whether the numbers came from the database or from a fixture.
 */
import { describe, expect, it } from 'vitest'
import { OwnerRequest } from './helpers/principal'

const handler = () => import('@/server/handlers/diagnostics/capacity/route')

describe('GET /api/diagnostics/capacity', () => {
  it('refuses an anonymous request', async () => {
    const { GET } = await handler()
    const res = await GET(new Request('http://localhost/api/diagnostics/capacity'))
    expect(res.status).toBe(401)
  })

  it('answers the measurement with its source, its instant and its commit', async () => {
    const { GET } = await handler()
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/capacity'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      ok: boolean
      source: string
      measuredAt: string
      commit: string
      measurements: unknown[]
      jobLimits: unknown[]
      budgets: { courseBytes: number; accountBytes: number }
    }
    expect(data.ok).toBe(true)
    expect(['database-statistics', 'fixture']).toContain(data.source)
    expect(Date.parse(data.measuredAt)).not.toBeNaN()
    expect(data.commit.length).toBeGreaterThan(0)
    expect(data.measurements.length).toBeGreaterThan(0)
    expect(data.jobLimits.length).toBeGreaterThan(0)
    expect(data.budgets.courseBytes).toBe(500 * 1024 * 1024)
  })

  it('carries the observability contract the three core modules state, not a restatement', async () => {
    const { GET } = await handler()
    const [{ RECORD_FAMILIES }, { CLOSED_DIMENSIONS, OPEN_DIMENSIONS }, { NOT_INSTRUMENTED }] =
      await Promise.all([
        import('@learning-hub/core/observability/retention'),
        import('@learning-hub/core/observability/dimensions'),
        import('@learning-hub/core/observability/not-instrumented'),
      ])
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/capacity'))
    const data = (await res.json()) as {
      observability: {
        families: Array<{ key: string; days: number | null; source: string }>
        dimensions: Array<{ key: string; values: number }>
        refusedDimensions: string[]
        notRecorded: Array<{ key: string; why: string }>
      }
    }
    // Same data, read from the modules: a copy pasted into the route would drift from the rule.
    expect(data.observability.families.map((f) => f.key)).toEqual(RECORD_FAMILIES.map((f) => f.key))
    expect(data.observability.families.map((f) => f.days)).toEqual(
      RECORD_FAMILIES.map((f) => f.days),
    )
    expect(data.observability.dimensions).toEqual(
      CLOSED_DIMENSIONS.map((d) => ({ key: d.key, values: d.values.length })),
    )
    expect(data.observability.refusedDimensions).toEqual([...OPEN_DIMENSIONS])
    expect(data.observability.notRecorded).toEqual(
      NOT_INSTRUMENTED.map((n) => ({ key: n.key, why: n.why })),
    )
    // A family with no period says who sets it instead of showing a number it does not have.
    const unperioded = data.observability.families.filter((f) => f.days === null)
    expect(unperioded.length).toBeGreaterThan(0)
    for (const family of unperioded) {
      expect(['configuration', 'platform', 'person-history']).toContain(family.source)
    }
  })

  it('names the tables the statistics did not report, so a gap is not read as flat growth', async () => {
    const { GET } = await handler()
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/capacity'))
    const data = (await res.json()) as { missing: string[]; flags: Array<{ table: string }> }
    expect(Array.isArray(data.missing)).toBe(true)
    expect(Array.isArray(data.flags)).toBe(true)
  })
})

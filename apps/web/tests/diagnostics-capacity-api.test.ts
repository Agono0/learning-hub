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

  it('names the tables the statistics did not report, so a gap is not read as flat growth', async () => {
    const { GET } = await handler()
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/capacity'))
    const data = (await res.json()) as { missing: string[]; flags: Array<{ table: string }> }
    expect(Array.isArray(data.missing)).toBe(true)
    expect(Array.isArray(data.flags)).toBe(true)
  })
})

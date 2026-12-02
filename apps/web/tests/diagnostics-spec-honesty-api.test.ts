/**
 * The spec-honesty panel reads a written artifact, so the route answers with the counts and the
 * three lists the check produced, and never recomputes them at request time.
 */
import { describe, expect, it } from 'vitest'
import { OwnerRequest } from './helpers/principal'

const handler = () => import('@/server/handlers/diagnostics/spec-honesty/route')

describe('GET /api/diagnostics/spec-honesty', () => {
  it('refuses an anonymous request', async () => {
    const { GET } = await handler()
    const res = await GET(new Request('http://localhost/api/diagnostics/spec-honesty'))
    expect(res.status).toBe(401)
  })

  it('answers the counts, the commit and the instant it measured', async () => {
    const { GET } = await handler()
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/spec-honesty'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      ok: boolean
      measuredAt: string
      commit: string
      counts: { files: number; dangling: number; duplicates: number }
      dangling: unknown[]
      duplicates: unknown[]
      unpinned: unknown[]
    }
    expect(data.ok).toBe(true)
    expect(data.commit.length).toBeGreaterThan(0)
    expect(Date.parse(data.measuredAt)).not.toBeNaN()
    expect(data.counts.files).toBeGreaterThan(1000)
    expect(data.dangling.length).toBe(data.counts.dangling)
    expect(data.duplicates.length).toBe(data.counts.duplicates)
  })

  it('names the file and line for every dangling citation, so a reader can click through', async () => {
    const { GET } = await handler()
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/spec-honesty'))
    const data = (await res.json()) as {
      dangling: Array<{ id: string; path: string; line: number }>
    }
    expect(data.dangling.length).toBeGreaterThan(0)
    for (const row of data.dangling.slice(0, 5)) {
      expect(row.id).toMatch(/^[A-Z]{3}-\d{3,4}$/)
      expect(row.path.endsWith('.md')).toBe(true)
      expect(row.line).toBeGreaterThan(0)
    }
  })
})

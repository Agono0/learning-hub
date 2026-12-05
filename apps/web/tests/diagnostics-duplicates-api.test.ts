/**
 * /api/diagnostics/duplicates answers with what the scan found and, just as importantly, with what
 * it could not check. A screen built on this route must never read as an all-clear while a set it
 * could not run is silently missing, so the unchecked list is part of the contract.
 */
import { describe, expect, it } from 'vitest'
import { OwnerRequest } from './helpers/principal'

const handler = () => import('@/server/handlers/diagnostics/duplicates/route')

describe('GET /api/diagnostics/duplicates', () => {
  it('refuses an anonymous request', async () => {
    const { GET } = await handler()
    const res = await GET(new Request('http://localhost/api/diagnostics/duplicates'))
    expect(res.status).toBe(401)
  })

  it('answers the sets it checked, the constraints it found, and what it could not check', async () => {
    const { GET } = await handler()
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/duplicates'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      ok: boolean
      checkedAt: string
      findings: unknown[]
      unchecked: { key: string; reason: string }[]
      uncheckedIndexes: string[]
      liveConstraints: { key: string; index: string }[]
      reachedLimit: boolean
    }
    expect(data.ok).toBe(true)
    expect(typeof data.checkedAt).toBe('string')
    expect(Array.isArray(data.findings)).toBe(true)
    expect(data.reachedLimit).toBe(false)
    // The set this schema cannot express is named with its reason, not dropped.
    const unchecked = data.unchecked.find((entry) => entry.key === 'accepted-answer-per-question')
    expect(unchecked).toBeDefined()
    expect(unchecked!.reason.length).toBeGreaterThan(20)
    // The real index behind each set is reported beside the spec's own constraint name.
    expect(data.liveConstraints.map((entry) => entry.index)).toContain(
      'certificates_course_user_idx',
    )
  })
})

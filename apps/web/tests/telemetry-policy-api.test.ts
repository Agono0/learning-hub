/**
 * Telemetry policy API (ENC-164): four paths, each with what it may carry, the crash redaction list
 * and the quarterly sample.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

type Handlers = { policy: typeof import('@/server/handlers/telemetry/policy/route') }
let H: Handlers

beforeAll(async () => {
  H = { policy: await import('@/server/handlers/telemetry/policy/route') }
})

describe('GET /api/telemetry/policy', () => {
  it('names the four paths and their allowed fields', async () => {
    const res = await H.policy.GET(Req('http://localhost/api/telemetry/policy'))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.paths.map((p: { path: string }) => p.path)).toEqual([
      'trace',
      'crash',
      'analytics',
      'diagnosticLog',
    ])
    const analytics = body.paths.find((p: { path: string }) => p.path === 'analytics')
    expect(analytics.allows).toEqual(['action'])
    expect(body.redaction.map((r: { field: string }) => r.field)).toEqual([
      'itemId',
      'title',
      'longBase64',
    ])
    expect(body.sample).toEqual({ traces: 1, crashReports: 1, analyticsEvents: 50 })
  })
})

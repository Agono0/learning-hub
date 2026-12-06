/**
 * Telemetry policy API (ENC-164): four paths, each with what it may carry, the crash redaction list
 * and the quarterly sample.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

type Handlers = { policy: typeof import('@/server/handlers/telemetry/policy/route') }
let H: Handlers

beforeAll(async () => {
  H = { policy: await import('@/server/handlers/telemetry/policy/route') }
})

describe('GET /api/telemetry/policy', () => {
  it('names the four paths and their allowed fields', async () => {
    const res = await H.policy.GET(new Request('http://localhost/api/telemetry/policy'))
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
    // What the crash redactor removes from crash text before it leaves the page, so a longer list
    // means more is scrubbed, never less. `email` and `queryUrl` came in with `scrub.ts` itself
    // (037daa6f0) and `redactCrashText` applies both, replacing an address with
    // `[redacted:email]` and any URL carrying a query with `[redacted:url]`; the core suite pins
    // the same five.
    expect(body.redaction.map((r: { field: string }) => r.field)).toEqual([
      'itemId',
      'title',
      'longBase64',
      'email',
      'queryUrl',
    ])
    expect(body.sample).toEqual({ traces: 1, crashReports: 1, analyticsEvents: 50 })
  })
})

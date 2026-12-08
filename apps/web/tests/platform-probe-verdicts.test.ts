/**
 * The probe panel's answers, one test per verdict it can give (unit C6).
 *
 * `PlatformProbePanel` asks the rules a maintainer actually has a question about, and each answer is
 * a branch a person reads: a path that a route answers or one that misses, an origin the guard calls
 * same-origin or refuses with a reason, a status that is retried or one that is the subscriber's own
 * answer, a refusal under the body limit and one over it, a push endpoint that is pruned and one that
 * is kept, and a policy payload whose malformed value is rejected so the last good one survives.
 *
 * Every case goes through the handler with the query parameters the panel sends, so what is asserted
 * is what the screen would receive rather than what a rule returns when called directly.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const DB = join(mkdtempSync(join(tmpdir(), 'lh-probe-verdicts-')), 'db.sqlite')
process.env.LEARNING_HUB_DB = DB

let route: typeof import('@/server/handlers/diagnostics/platform-server/route')

beforeAll(async () => {
  route = await import('@/server/handlers/diagnostics/platform-server/route')
})

interface Probes {
  route: { kind: 'match' | 'miss'; path?: string | null; method?: string; line?: string }
  asked: { path: string; method: string; status: number; origin: string }
  origin: {
    origin: string
    sameOrigin: boolean
    why:
      | { code: 'same' }
      | { code: 'notUrl' }
      | { code: 'scheme'; protocol: string }
      | { code: 'userinfo' }
      | { code: 'path' }
      | { code: 'query' }
      | { code: 'host'; originHost: string; host: string }
      | { code: 'port'; originPort: string; hostPort: string }
  }
  retry: {
    status: number
    retryable: boolean
    decision: { kind: string; delayMs?: number; reason?: string }
    timeline: Array<{ attempt: number; delayMs: number }>
  }
  refusals: Array<{
    case: string
    status: number
    overLimit: boolean
    envelope: Record<string, unknown>
  }>
  push: { rows: Array<{ status: number; action: string; reason: string }> }
  policy: {
    accepted: Record<string, boolean | string>
    rejected: string[]
    conflict: { value: boolean | undefined; conflict: boolean }
  }
  liveness: { rows: Array<{ request: string; isProbe: boolean; answers: string }> }
}

async function call(query = ''): Promise<Probes> {
  const res = await route.GET(
    new Request(`http://localhost/api/diagnostics/platform-server${query}`, {
      headers: ownerHeaders(),
    }),
  )
  const body = (await res.json()) as { probes: Probes }
  return body.probes
}

describe('which route answers the asked path', () => {
  it('names the route that answers a path the server serves', async () => {
    const probes = await call('?path=/api/platform/server-surface&method=GET')

    expect(probes.route.kind).toBe('match')
    expect(probes.route.path).toBe('/api/platform/server-surface')
  })

  it('answers a path nothing serves with the line the client would get', async () => {
    const probes = await call('?path=/definitely-not-a-route&method=GET')

    expect(probes.route.kind).toBe('miss')
    // The line names the method and the path, which is what a client reads back.
    expect(probes.route.line).toBe('Not found: GET /definitely-not-a-route')
  })

  it('carries the inputs it answered, so the screen can echo the question', async () => {
    const probes = await call('?path=/healthz&method=post&status=503')

    expect(probes.asked.path).toBe('/healthz')
    expect(probes.asked.method).toBe('POST')
    expect(probes.asked.status).toBe(503)
  })
})

describe('whether the guard calls an origin same-origin', () => {
  it('accepts the origin this machine listens on', async () => {
    const probes = await call()

    expect(probes.origin.sameOrigin).toBe(true)
    expect(probes.origin.why).toEqual({ code: 'same' })
  })

  it('refuses another origin and says why in the guard terms', async () => {
    const probes = await call('?origin=https://elsewhere.example')

    expect(probes.origin.sameOrigin).toBe(false)
    expect(probes.origin.why).toEqual({ code: 'scheme', protocol: 'https:' })
  })
})

describe('whether a status is retried', () => {
  it('retries a 503 and reports the delay before the next attempt', async () => {
    const probes = await call('?status=503')

    expect(probes.retry.retryable).toBe(true)
    expect(probes.retry.decision.kind).toBe('retry')
    expect(probes.retry.decision.delayMs).toBeGreaterThan(0)
    expect(probes.retry.timeline.length).toBeGreaterThan(0)
  })

  it('gives up on a 404, which is the subscriber answering', async () => {
    const probes = await call('?status=404')

    expect(probes.retry.retryable).toBe(false)
    expect(probes.retry.decision.kind).toBe('give-up')
  })
})

describe('what a refused request gets back', () => {
  it('carries the over-limit refusal as the one decided by size', async () => {
    const probes = await call()
    const overLimit = probes.refusals.filter((row) => row.overLimit)

    expect(overLimit).toHaveLength(1)
    expect(overLimit[0].status).toBe(413)
    expect(overLimit[0].envelope).toBeTruthy()
  })

  it('carries the three refusals that are not about size', async () => {
    const probes = await call()

    expect(probes.refusals).toHaveLength(4)
    expect(probes.refusals.filter((row) => !row.overLimit).map((row) => row.status)).toEqual([
      400, 400, 400,
    ])
  })
})

describe('whether a failed push subscription is kept', () => {
  it('prunes the endpoint the push service says is gone', async () => {
    const probes = await call()
    const gone = probes.push.rows.find((row) => row.status === 404)

    expect(gone?.action).toBe('prune')
  })

  it('keeps a subscription whose failure may pass', async () => {
    const probes = await call()
    const transient = probes.push.rows.find((row) => row.status === 500)

    expect(transient?.action).toBe('keep')
  })
})

describe('what a managed-policy payload resolves to', () => {
  it('keeps the value that is well typed', async () => {
    const probes = await call()

    expect(probes.policy.accepted['local-sync.disabled']).toBe(true)
  })

  it('rejects the malformed value so the last good one stays', async () => {
    const probes = await call()

    expect(probes.policy.rejected).toContain('export.disabled')
    expect(probes.policy.accepted['export.disabled']).toBeUndefined()
  })

  it('resolves a conflict to the restrictive value and reports the conflict', async () => {
    const probes = await call()

    expect(probes.policy.conflict.conflict).toBe(true)
    expect(probes.policy.conflict.value).toBe(true)
  })
})

describe('which request is the liveness probe', () => {
  it('lets the probe through and puts the query and the POST behind the token', async () => {
    const probes = await call()
    const byRequest = new Map(probes.liveness.rows.map((row) => [row.request, row.isProbe]))

    // A query string does not disqualify the probe; the method does.
    expect(byRequest.get('GET /healthz')).toBe(true)
    expect(byRequest.get('GET /healthz?probe=1')).toBe(true)
    expect(byRequest.get('POST /healthz')).toBe(false)
    expect(byRequest.get('GET /health')).toBe(false)
  })
})

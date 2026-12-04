/**
 * The weekly digest run, planned as the screen plans it (unit C6, spec PLAT-1772 and PLAT-1774).
 *
 * The unit's done table asks for one test covering routing, retry and the delivery plan. Each rule
 * module has its own test; this one exercises them composed, through `planDigestRun`, which is the
 * function `/inbox/digest`, `/notifications` and `/diagnostics` read. The point is the seam: a plan
 * that says which subscriber hears about the event, what a failure costs, and what the run logs.
 */
import { describe, expect, it } from 'vitest'

import {
  DIGEST_EVENT_TYPE,
  planDigestRun,
  pushLogLine,
  subscriberId,
} from '../src/platform-server/delivery-run'
import { afterAttempt, DEFAULT_RETRY_POLICY } from '../src/platform-server/retry'
import {
  findRoute,
  duplicateRouteKeys,
  routeCounts,
  notFoundMessage,
} from '../src/platform-server/routing'
import { routeManifest, manifestKeys } from '../src/platform-server/manifest'
import { checkRequest } from '../src/platform-server/verdict'
import { readGuardConfig } from '../src/platform-server/guard'
import { SYSTEM_ROUTES } from '../src/platform-server/system'

const week = { reviews: 42, xp: 310, focusMinutes: 95.6, trees: 3, trueRetention: 0.82 }
const NOW = new Date('2026-12-03T09:00:00.000Z')

const env = (extra: Record<string, string> = {}) => ({ ...extra })

describe('digest run plan', () => {
  it('plans a silent run when nothing is configured, and says so instead of failing', () => {
    const plan = planDigestRun({ now: NOW, week, targets: [], env: env() })
    expect(plan.plan.silent).toBe(true)
    expect(plan.plan.webhookDeliveries).toBe(0)
    expect(plan.plan.push).toBe(false)
    expect(plan.lines.noTargets).toContain('no LEARNING_HUB_WEBHOOKS targets configured')
  })

  it('covers the rolling seven days before the run', () => {
    const plan = planDigestRun({ now: NOW, week, targets: [], env: env() })
    expect(plan.window.until).toBe(NOW.toISOString())
    expect(Date.parse(plan.window.until) - Date.parse(plan.window.since)).toBe(
      7 * 24 * 60 * 60 * 1000,
    )
  })

  it('rounds focus minutes in the push body only', () => {
    const plan = planDigestRun({ now: NOW, week, targets: [], env: env() })
    expect(plan.pushBody).toContain('96 focus minutes')
    expect(plan.summary.week.focusMinutes).toBe(95.6)
  })

  it('names subscribers by id, never by their URL', () => {
    const url = 'https://example.test/hooks/secret-token'
    const plan = planDigestRun({
      now: NOW,
      week,
      targets: [{ event: DIGEST_EVENT_TYPE, url }],
      env: env(),
    })
    expect(plan.subscribers[0]!.id).toBe(subscriberId(url))
    expect(JSON.stringify(plan)).not.toContain('secret-token')
  })

  it('routes the event to matching subscribers and explains the ones it skips', () => {
    const plan = planDigestRun({
      now: NOW,
      week,
      targets: [
        { event: DIGEST_EVENT_TYPE, url: 'https://a.test/hook' },
        { event: 'card.reviewed', url: 'https://b.test/hook' },
        { event: '*', url: 'https://c.test/hook' },
      ],
      env: env(),
    })
    expect(plan.delivery.targets).toEqual([
      subscriberId('https://a.test/hook'),
      subscriberId('https://c.test/hook'),
    ])
    expect(plan.delivery.skipped).toEqual([
      { id: subscriberId('https://b.test/hook'), reason: 'type-mismatch' },
    ])
    expect(plan.delivery.fatalOnFailure).toBe(false)
  })

  it('turns the push leg on only when both VAPID halves are present', () => {
    const half = planDigestRun({
      now: NOW,
      week,
      targets: [],
      env: env({ VAPID_PUBLIC_KEY: 'pub' }),
    })
    expect(half.push.configured).toBe(false)
    const both = planDigestRun({
      now: NOW,
      week,
      targets: [],
      env: env({ VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv' }),
    })
    expect(both.push.configured).toBe(true)
    expect(both.push.payload.tag).toBe('lh-digest')
    expect(both.push.subject).toBe('mailto:hub@learning-hub.local')
  })

  it('publishes the retry schedule a failure will actually follow', () => {
    const plan = planDigestRun({ now: NOW, week, targets: [], env: env() })
    expect(plan.retry.maxAttempts).toBe(DEFAULT_RETRY_POLICY.maxAttempts)
    expect(plan.retry.schedule).toEqual([1000, 2000, 4000, 8000])
    expect(plan.retry.totalWaitMs).toBe(15_000)
  })

  it('logs the device count the push leg reports', () => {
    expect(pushLogLine(2)).toBe('[digest] push sent to 2 device(s)')
  })
})

describe('delivery attempts against the retry policy', () => {
  it('delivers on the first 2xx', () => {
    expect(afterAttempt(200, 1)).toEqual({ kind: 'delivered', status: 200 })
  })

  it('retries a transient failure with the policy delay, then delivers', () => {
    expect(afterAttempt(503, 1)).toEqual({ kind: 'retry', status: 503, delayMs: 1000 })
    expect(afterAttempt(503, 2)).toEqual({ kind: 'retry', status: 503, delayMs: 2000 })
    expect(afterAttempt(200, 3)).toEqual({ kind: 'delivered', status: 200 })
  })

  it('gives up on a client error without retrying it', () => {
    expect(afterAttempt(404, 1)).toEqual({
      kind: 'give-up',
      status: 404,
      reason: 'not-retryable',
    })
  })

  it('gives up when the attempt budget is spent', () => {
    expect(afterAttempt(500, 5)).toEqual({
      kind: 'give-up',
      status: 500,
      reason: 'attempts-exhausted',
    })
  })
})

describe('server routing and the guard, as the diagnostics screen reads them', () => {
  const routes = SYSTEM_ROUTES.map((route) => ({ method: route.method, path: route.path }))

  it('resolves the liveness probe and misses everything else', () => {
    expect(findRoute(routes, 'GET', new URL('http://127.0.0.1:3300/healthz')).kind).toBe('match')
    const miss = findRoute(routes, 'POST', new URL('http://127.0.0.1:3300/healthz'))
    expect(miss.kind).toBe('not-found')
    expect(notFoundMessage('post', new URL('http://127.0.0.1:3300/healthz?token=x'))).toBe(
      'Not found: POST /healthz',
    )
  })

  it('claims no key twice and counts the surface by method', () => {
    expect(duplicateRouteKeys(routes)).toEqual([])
    // The system surface is five GET routes: /health, /ready, /readyz, /healthz and /plugins.
    expect(routes.map((route) => route.path).sort()).toEqual([
      '/health',
      '/healthz',
      '/plugins',
      '/ready',
      '/readyz',
    ])
    expect(routeCounts(routes)).toEqual({ GET: 5 })
    expect(manifestKeys(routeManifest(routes))).toEqual([
      'GET /health',
      'GET /healthz',
      'GET /plugins',
      'GET /ready',
      'GET /readyz',
    ])
  })

  it('refuses a rebinding host before it looks at a token', () => {
    const config = readGuardConfig({ LEARNING_HUB_API_TOKEN: 'secret-token' })
    const verdict = checkRequest(
      {
        method: 'GET',
        url: '/health',
        host: 'evil.test',
        origin: null,
        secFetchSite: null,
        authorization: 'Bearer secret-token',
      },
      config,
    )
    expect(verdict).toEqual({ ok: false, status: 421, reason: 'host-not-allowed' })
  })

  it('serves the liveness probe without a token and refuses a missing one elsewhere', () => {
    const config = readGuardConfig({ LEARNING_HUB_API_TOKEN: 'secret-token' })
    const base = {
      host: '127.0.0.1:3300',
      origin: null,
      secFetchSite: null,
      authorization: null,
    }
    expect(checkRequest({ ...base, method: 'GET', url: '/healthz' }, config)).toEqual({ ok: true })
    expect(checkRequest({ ...base, method: 'GET', url: '/health' }, config)).toEqual({
      ok: false,
      status: 401,
      reason: 'token-required',
    })
  })
})

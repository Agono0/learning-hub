/**
 * The platform server's rules, exercised as decisions (unit C6, PLAT-1770 to PLAT-1779).
 *
 * The diagnostics screen proves what a person reads. This file proves what the rules underneath it
 * decide, one module at a time, because a rule only ever reached through one handler's response shape
 * is a rule whose edge cases nobody has chosen: a duplicate route key, a widened bind with no token,
 * a retry that should give up rather than wait, a webhook URL that must not survive in an error
 * message, a composition root that stops being a pure re-export.
 */
import { describe, expect, it } from 'vitest'
import {
  duplicateRouteKeys,
  findRoute,
  notFoundMessage,
  routeCounts,
  routeKey,
} from '../src/platform-server/routing'
import { authenticatedPaths, manifestKeys, routeManifest } from '../src/platform-server/manifest'
import type { AreaTable } from '../src/platform-server/route-areas'
import { compareSurfaces, describeParityGaps, isAtParity } from '../src/platform-server/parity'
import {
  analyseCompositionRoot,
  describeCompositionFailure,
  exportedNames,
  splitStatements,
  stripComments,
} from '../src/platform-server/composition'
import {
  claimedKeys,
  compositionGaps,
  crossAreaShadows,
  emptyAreas,
} from '../src/platform-server/route-areas'
import {
  MAX_BODY_BYTES,
  checkBodySize,
  errorEnvelope,
  exceededBodyLimit,
  issueDetail,
  mapError,
} from '../src/platform-server/http'
import {
  DEFAULT_HOST,
  DEFAULT_PORT,
  ServerConfigError,
  baseUrl,
  isLoopback,
  parsePort,
  resolveHost,
  resolveServerConfig,
} from '../src/platform-server/config-policy'
import { acceptsField, planDelivery } from '../src/platform-server/delivery-plan'
import {
  DEFAULT_RETRY_POLICY,
  afterAttempt,
  delayBeforeAttempt,
  isRetryableStatus,
  retrySchedule,
  totalWaitMs,
} from '../src/platform-server/retry'
import {
  REDACTED,
  describeFailure,
  isRedirectStatus,
  redirectHost,
  secretFragments,
} from '../src/platform-server/delivery'
import {
  DEFAULT_VAPID_SUBJECT,
  buildPushPayload,
  endpointLogPrefix,
  isPushConfigured,
  shouldPruneSubscription,
  summarizePush,
  vapidSubject,
} from '../src/platform-server/push'
import {
  SYSTEM_ROUTES,
  isSystemRoute,
  publicSystemRoutes,
  resolveDbPathDecision,
  workspaceDbPath,
} from '../src/platform-server/system'
import {
  exposedBindWarning,
  healthPayload,
  isLivenessPayload,
  livenessPayload,
} from '../src/platform-server/entry'

const url = (path: string) => new URL(`http://127.0.0.1:3300${path}`)

describe('routing', () => {
  const table = [
    { method: 'GET' as const, path: '/healthz' },
    { method: 'GET' as const, path: '/api/platform/digest' },
    { method: 'POST' as const, path: '/api/platform/digest' },
    { method: 'GET' as const, match: (u: URL) => u.pathname.startsWith('/api/courses/') },
  ]

  it('matches on the method as well as the path, and reports a miss with the method it looked for', () => {
    const hit = findRoute(table, 'post', url('/api/platform/digest'))
    expect(hit.kind).toBe('match')
    expect(hit.kind === 'match' && hit.route.method).toBe('POST')

    const miss = findRoute(table, 'DELETE', url('/api/platform/digest'))
    expect(miss).toEqual({ kind: 'not-found', method: 'DELETE', pathname: '/api/platform/digest' })
  })

  it('tries a matcher route, so a dynamic path is not a 404', () => {
    const hit = findRoute(table, 'GET', url('/api/courses/42'))
    expect(hit.kind).toBe('match')
    expect(hit.kind === 'match' && hit.index).toBe(3)
  })

  it('names a duplicate key once, and only for routes that claim an exact path', () => {
    const duplicated = duplicateRouteKeys([
      { method: 'GET', path: '/a' },
      { method: 'POST', path: '/a' },
      { method: 'GET', path: '/a' },
      { method: 'GET', match: () => true },
      { method: 'GET', match: () => true },
    ])
    expect(duplicated).toEqual(['GET /a'])
    expect(routeKey({ method: 'GET', match: () => true })).toBeNull()
  })

  it('never puts the query in the 404 line, because a query can carry a token', () => {
    const line = notFoundMessage('get', url('/api/private?token=abc123'))
    expect(line).toBe('Not found: GET /api/private')
    expect(line).not.toContain('abc123')
  })

  it('counts the surface by method, matcher routes included', () => {
    expect(routeCounts(table)).toEqual({ GET: 3, POST: 1 })
  })
})

describe('the route manifest', () => {
  const routes = [
    { method: 'GET' as const, path: '/healthz' },
    { method: 'GET' as const, path: '/api/platform/digest' },
    { method: 'POST' as const, path: '/api/platform/digest' },
    { method: 'GET' as const, match: () => true },
  ]

  it('lists exact routes in path order, counts matcher routes apart, and marks only the public one', () => {
    const manifest = routeManifest(routes)
    expect(manifestKeys(manifest)).toEqual([
      'GET /api/platform/digest',
      'POST /api/platform/digest',
      'GET /healthz',
    ])
    expect(manifest.matcherCount).toBe(1)
    expect(manifest.counts).toEqual({ GET: 3, POST: 1 })
    expect(manifest.entries.filter((entry) => entry.unauthenticated).map((e) => e.path)).toEqual([
      '/healthz',
    ])
  })

  it('asks for a token on every path except the public one, and on none when no token is configured', () => {
    const manifest = routeManifest(routes)
    expect(authenticatedPaths(manifest, false)).toEqual([])
    // The public path is the one entry left out: that is what "unauthenticated" buys it.
    expect(authenticatedPaths(manifest, true)).toEqual([
      '/api/platform/digest',
      '/api/platform/digest',
    ])
  })
})

describe('parity between declared surfaces', () => {
  it('separates a gap from a unique entry, and calls an identical set parity', () => {
    const report = compareSurfaces({
      web: ['GET /a', 'GET /b'],
      cli: ['GET /a', 'GET /b'],
      mcp: ['GET /a'],
    })
    expect(report.union).toEqual(['GET /a', 'GET /b'])
    expect(report.shared).toEqual(['GET /a'])
    expect(report.gaps).toEqual([{ entry: 'GET /b', missingFrom: ['mcp'] }])
    expect(describeParityGaps(report)).toEqual(['GET /b is missing from mcp'])
    expect(isAtParity(report)).toBe(false)

    const unique = compareSurfaces({ web: ['GET /a', 'GET /only-here'], cli: ['GET /a'] })
    expect(unique.unique).toEqual([{ entry: 'GET /only-here', host: 'web' }])
    expect(isAtParity(unique)).toBe(false)

    expect(isAtParity(compareSurfaces({ web: ['GET /a'], cli: ['GET /a'] }))).toBe(true)
  })

  it('collapses a duplicate inside one host, because that is a route-table problem and not a gap', () => {
    const report = compareSurfaces({ web: ['GET /a', 'GET /a'], cli: ['GET /a'] })
    expect(report.gaps).toEqual([])
    expect(report.unique).toEqual([])
  })
})

describe('the composition root', () => {
  it('strips comments without eating a URL in a string', () => {
    const source = "// a note\nexport * from './a'\n/* block */\nconst u = 'http://x.example/a'\n"
    const stripped = stripComments(source)
    expect(stripped).not.toContain('a note')
    expect(stripped).not.toContain('block')
    expect(stripped).toContain('http://x.example/a')
  })

  it('keeps a re-export clause that spans several lines as one statement', () => {
    const statements = splitStatements(
      "export {\n  a,\n  b as c,\n} from './m';\nexport * from './n'\n",
    )
    expect(statements).toHaveLength(2)
    expect(exportedNames(statements[0]!)).toEqual(['a', 'c'])
  })

  it('names what a pure re-export exposes and passes it', () => {
    const report = analyseCompositionRoot(
      "export { type Route } from './route'\nexport * from './db'\n",
    )
    expect(report.pure).toBe(true)
    expect(report.exports).toContain('Route')
    expect(describeCompositionFailure(report)).toBe('composition root is a pure re-export')
  })

  it('fails a composition root that does more than export, and says which token did it', () => {
    const report = analyseCompositionRoot("import { db } from './db'\nexport * from './db'\n")
    expect(report.pure).toBe(false)
    expect(report.violations[0]?.token).toBe('import')
    expect(describeCompositionFailure(report)).toContain('found "import"')
  })
})

describe('route areas', () => {
  const a = { area: 'a', routes: [{ method: 'GET' as const, path: '/one' }] }
  const b = {
    area: 'b',
    routes: [
      { method: 'GET' as const, path: '/one' },
      { method: 'GET' as const, path: '/two' },
    ],
  }
  const matchersOnly: AreaTable = {
    area: 'm',
    routes: [{ method: 'GET', match: () => true }],
  }

  it('claims exact keys and leaves matcher routes claiming nothing', () => {
    expect(claimedKeys(b)).toEqual(['GET /one', 'GET /two'])
    expect(claimedKeys(matchersOnly)).toEqual([])
  })

  it('names a key two areas claim, with the first in composition order keeping it', () => {
    expect(crossAreaShadows([a, b])).toEqual([{ key: 'GET /one', winner: 'a', shadowed: ['b'] }])
  })

  it('does not call an area with only matcher routes empty', () => {
    const tables: AreaTable[] = [a, matchersOnly, { area: 'z', routes: [] }]
    expect(emptyAreas(tables)).toEqual(['z'])
  })

  it('reports a table the composition never spreads, a name with no table, and a repeated spread', () => {
    expect(compositionGaps([a, b], ['a', 'a', 'ghost'])).toEqual({
      missing: ['b'],
      unknown: ['ghost'],
      repeated: ['a'],
    })
  })
})

describe('the HTTP envelope', () => {
  it('refuses a declared body over the limit before reading it, and allows one at the limit', () => {
    expect(checkBodySize(String(MAX_BODY_BYTES + 1))).toEqual({
      ok: false,
      status: 413,
      message: 'Request body too large',
    })
    expect(checkBodySize(String(MAX_BODY_BYTES)).ok).toBe(true)
    // A chunked request declares nothing, so the streamed count is the only guard left.
    expect(checkBodySize(null).ok).toBe(true)
    expect(exceededBodyLimit(MAX_BODY_BYTES + 1)).toBe(true)
    expect(exceededBodyLimit(MAX_BODY_BYTES)).toBe(false)
  })

  it('carries detail only when there is detail', () => {
    expect(errorEnvelope('nope')).toEqual({ error: 'nope' })
    expect(errorEnvelope('nope', { field: 'port' })).toEqual({
      error: 'nope',
      detail: { field: 'port' },
    })
  })

  it('keeps a known status, and hides an unknown error behind 500 and one sentence', () => {
    expect(mapError({ name: 'ApiError', status: 409, message: 'already exists' })).toMatchObject({
      status: 409,
      sanitized: false,
    })
    // Only a real ApiError carries its status out; any other object that happens to have one is hidden.
    expect(mapError({ status: 409, message: 'already exists' })).toEqual({
      status: 500,
      message: 'Internal error',
      sanitized: true,
    })
    expect(mapError({ name: 'CardNotFoundError', message: 'no card' })).toMatchObject({
      status: 404,
    })
    expect(mapError({ name: 'ValidationError', message: 'bad' })).toMatchObject({ status: 400 })
    const hidden = mapError(new Error('open /home/sandbox/db.sqlite failed'))
    expect(hidden).toEqual({ status: 500, message: 'Internal error', sanitized: true })
    expect(JSON.stringify(hidden)).not.toContain('/home/sandbox')
  })

  it('flattens validation issues into a path a person can read', () => {
    expect(issueDetail([{ path: ['body', 0, 'key'], message: 'required' }])).toEqual([
      { path: 'body.0.key', message: 'required' },
    ])
  })
})

describe('the server configuration policy', () => {
  it('reads a port, refuses a bad one with the field named, and defaults when unset', () => {
    expect(parsePort(undefined)).toEqual({ port: DEFAULT_PORT, source: 'default' })
    expect(parsePort('  ')).toEqual({ port: DEFAULT_PORT, source: 'default' })
    expect(parsePort('8080')).toEqual({ port: 8080, source: 'env' })
    for (const bad of ['eighty', '0', '70000']) {
      expect(() => parsePort(bad)).toThrow(ServerConfigError)
      try {
        parsePort(bad)
      } catch (error) {
        expect((error as ServerConfigError).field).toBe('port')
      }
    }
  })

  it('prefers the flag, then the environment, and treats an empty value as absent', () => {
    expect(resolveHost({ hostFlag: '10.0.0.5', hostEnv: '10.0.0.6' })).toEqual({
      host: '10.0.0.5',
      source: 'flag',
    })
    expect(resolveHost({ hostFlag: '   ', hostEnv: '10.0.0.6' })).toEqual({
      host: '10.0.0.6',
      source: 'env',
    })
    expect(resolveHost({ hostFlag: '', hostEnv: '' })).toEqual({
      host: DEFAULT_HOST,
      source: 'default',
    })
  })

  it('warns when the bind is widened with no token, and when the port is a default', () => {
    expect(isLoopback('127.0.0.1')).toBe(true)
    expect(isLoopback('::1')).toBe(true)
    expect(isLoopback('0.0.0.0')).toBe(false)

    const widened = resolveServerConfig({ hostEnv: '0.0.0.0', portEnv: '4000' })
    expect(widened.exposed).toBe(true)
    expect(widened.warnings.join(' ')).toContain('no authentication')

    const defaults = resolveServerConfig({})
    expect(defaults.exposed).toBe(false)
    expect(defaults.warnings.join(' ')).toContain(String(DEFAULT_PORT))
  })

  it('brackets an IPv6 host in the URL it prints', () => {
    expect(baseUrl({ host: '::1', port: 3300 })).toBe('http://[::1]:3300')
    expect(baseUrl({ host: '127.0.0.1', port: 3300 })).toBe('http://127.0.0.1:3300')
  })
})

describe('the delivery plan', () => {
  const event = { type: 'weekly-digest', payload: { severity: 'routine' } }

  it('skips a subscriber that asked for another event type, and one its own filter rejects', () => {
    const plan = planDelivery(
      [
        { id: 'every', eventType: '*' },
        { id: 'reviews-only', eventType: 'review-due' },
        { id: 'critical-only', eventType: '*', accepts: acceptsField('severity', 'critical') },
      ],
      event,
    )
    expect(plan.targets.map((target) => target.id)).toEqual(['every'])
    expect(plan.skipped).toEqual([
      { id: 'reviews-only', reason: 'type-mismatch' },
      { id: 'critical-only', reason: 'rejected-by-filter' },
    ])
    expect(plan.fatalOnFailure).toBe(false)
  })

  it('makes the fan-out fatal only when a target that survives the filters is critical', () => {
    const plan = planDelivery(
      [
        { id: 'optional', eventType: '*' },
        { id: 'critical-but-skipped', eventType: 'review-due', critical: true },
        { id: 'critical', eventType: '*', critical: true },
      ],
      event,
    )
    expect(plan.fatalOnFailure).toBe(true)
    expect(plan.skipped.map((skip) => skip.id)).toEqual(['critical-but-skipped'])
  })
})

describe('the retry policy', () => {
  it('retries a transient status and treats a 404 as the subscriber answering', () => {
    expect(isRetryableStatus(undefined)).toBe(true)
    expect(isRetryableStatus(503)).toBe(true)
    expect(isRetryableStatus(404)).toBe(false)
  })

  it('backs off exponentially, capped, and starts at zero for attempt zero', () => {
    const first = delayBeforeAttempt(1)
    expect(first).toBe(DEFAULT_RETRY_POLICY.baseDelayMs)
    expect(delayBeforeAttempt(2)).toBe(Math.min(first * 2, DEFAULT_RETRY_POLICY.maxDelayMs))
    expect(delayBeforeAttempt(0)).toBe(0)
    expect(delayBeforeAttempt(50)).toBe(DEFAULT_RETRY_POLICY.maxDelayMs)
  })

  it('pins the schedule, and the total wait is the schedule summed', () => {
    const schedule = retrySchedule()
    expect(schedule).toHaveLength(DEFAULT_RETRY_POLICY.maxAttempts - 1)
    expect(totalWaitMs()).toBe(schedule.reduce((sum, delay) => sum + delay, 0))
  })

  it('decides per attempt: delivered, retry with a delay, or give up saying which reason', () => {
    expect(afterAttempt(204, 1)).toEqual({ kind: 'delivered', status: 204 })
    expect(afterAttempt(503, 1)).toMatchObject({ kind: 'retry', status: 503 })
    expect(afterAttempt(404, 1)).toEqual({
      kind: 'give-up',
      status: 404,
      reason: 'not-retryable',
    })
    expect(afterAttempt(503, DEFAULT_RETRY_POLICY.maxAttempts)).toEqual({
      kind: 'give-up',
      status: 503,
      reason: 'attempts-exhausted',
    })
  })
})

describe('delivery safety', () => {
  const endpoint = 'https://push.example.com/send/device-token-abc?key=secret-value'

  it('lists the parts of an endpoint that could be a secret, and drops fragments too short to be one', () => {
    const fragments = secretFragments(endpoint)
    expect(fragments).toContain('device-token-abc')
    expect(fragments).toContain('secret-value')
    expect(fragments.every((fragment) => fragment.length >= 3)).toBe(true)
  })

  it('removes every fragment from an error message, keeping only the error and the redaction', () => {
    const described = describeFailure(new Error(`POST ${endpoint} failed`), endpoint)
    expect(described).toContain(REDACTED)
    expect(described).not.toContain('device-token-abc')
    expect(described).not.toContain('secret-value')
    expect(describeFailure('a string', endpoint)).toBe('non-error thrown')
  })

  it('treats a redirect as a delivery answer, and logs only its host', () => {
    expect(isRedirectStatus(302)).toBe(true)
    expect(isRedirectStatus(399)).toBe(true)
    expect(isRedirectStatus(400)).toBe(false)
    expect(redirectHost(null, endpoint)).toBe('none')
    expect(redirectHost('/elsewhere', endpoint)).toBe('push.example.com')
    expect(redirectHost('https://other.example/x?y=1', endpoint)).toBe('other.example')
    expect(redirectHost('http://[bad', endpoint)).toBe('unparseable')
  })
})

describe('push', () => {
  it('is unconfigured until both keys are present, and never sends an undefined subject', () => {
    expect(isPushConfigured({})).toBe(false)
    expect(isPushConfigured({ VAPID_PUBLIC_KEY: 'p' })).toBe(false)
    expect(isPushConfigured({ VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'k' })).toBe(true)
    expect(vapidSubject({})).toBe(DEFAULT_VAPID_SUBJECT)
    expect(vapidSubject({ VAPID_SUBJECT: '  mailto:a@b.example ' })).toBe('mailto:a@b.example')
  })

  it('prunes only a subscription the push service says is gone', () => {
    expect(shouldPruneSubscription(404)).toBe(true)
    expect(shouldPruneSubscription(410)).toBe(true)
    expect(shouldPruneSubscription(500)).toBe(false)
    expect(shouldPruneSubscription(undefined)).toBe(false)
  })

  it('shortens a long endpoint to a prefix, and the short-endpoint limit is stated rather than hidden', () => {
    const long = `https://push.example.com/send/${'t'.repeat(60)}`
    const logged = endpointLogPrefix(long)
    expect(logged.endsWith('…')).toBe(true)
    expect(logged.length).toBeLessThan(long.length)
    expect(logged).not.toContain('t'.repeat(60))

    // A prefix of 48 characters can be the whole of a short URL, which is why the diagnostics screen
    // prints a host instead of calling this function and trusting it to have shortened anything.
    const short = 'https://p.example/s/abc'
    expect(endpointLogPrefix(short)).toBe(`${short}…`)
  })

  it('omits an absent optional key rather than sending it as undefined, and folds the outcomes', () => {
    expect(buildPushPayload({ title: 't', body: 'b' })).toEqual({ title: 't', body: 'b' })
    expect(buildPushPayload({ title: 't', body: 'b', tag: 'x' })).toEqual({
      title: 't',
      body: 'b',
      tag: 'x',
    })
    expect(summarizePush(['sent', 'failed', 'sent', 'pruned'])).toEqual({ sent: 2, pruned: 1 })
  })
})

describe('the system surface and the database file it opens', () => {
  it('knows which system routes exist and which of them need no token', () => {
    const publicPaths = publicSystemRoutes().map((route) => route.path)
    // Two probes need no token, and only those two: /healthz (liveness) and /readyz (readiness).
    expect([...publicPaths].sort()).toEqual(['/healthz', '/readyz'])
    for (const path of publicPaths) {
      expect(isSystemRoute('GET', path)).toBe(true)
      expect(isSystemRoute('POST', path)).toBe(false)
    }
    expect(SYSTEM_ROUTES.length).toBeGreaterThan(publicPaths.length)
  })

  it('opens the explicit path first, then the environment, then the workspace, then the cwd', () => {
    const base = { env: {}, cwd: '/work/sub', workspaceRoot: '/work' }
    expect(resolveDbPathDecision({ ...base, explicit: '/tmp/x.db' })).toBe('/tmp/x.db')
    expect(resolveDbPathDecision({ ...base, env: { LEARNING_HUB_DB: '/tmp/env.db' } })).toBe(
      '/tmp/env.db',
    )
    expect(resolveDbPathDecision(base)).toBe('/work/data/learning-hub.db')
    expect(resolveDbPathDecision({ ...base, workspaceRoot: null })).toBe(
      '/work/sub/data/learning-hub.db',
    )
    expect(workspaceDbPath('/work///')).toBe('/work/data/learning-hub.db')
  })
})

describe('the entry module', () => {
  it('answers /health with a rounded uptime, and /healthz with one key and nothing else', () => {
    expect(healthPayload({ uptimeSeconds: 12.6, dbPath: '/tmp/db' })).toMatchObject({
      ok: true,
      uptimeSeconds: 13,
      db: '/tmp/db',
    })
    expect(livenessPayload()).toEqual({ ok: true })
    expect(isLivenessPayload({ ok: true })).toBe(true)
    expect(isLivenessPayload({ ok: true, version: '1.0.0' })).toBe(false)
    expect(isLivenessPayload({ ok: false })).toBe(false)
  })

  it('refuses a server with no token at boot, and says the opt-out no longer helps', () => {
    expect(exposedBindWarning({ allowUnauthenticated: true, hasToken: true })).toBeNull()
    const optedOut = exposedBindWarning({ allowUnauthenticated: true, hasToken: false })
    const refused = exposedBindWarning({ allowUnauthenticated: false, hasToken: false })
    expect(refused).toContain('refusing to start')
    expect(optedOut).toContain('refusing to start')
    expect(optedOut).toContain('no longer changes that')
    expect(optedOut).not.toBe(refused)
  })
})

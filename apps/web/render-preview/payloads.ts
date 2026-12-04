/**
 * Harness payloads. Composed from the same core rules the handlers call (planDigestRun,
 * retrySchedule, SYSTEM_ROUTES) so the numbers are the real formatter's output, not invented
 * strings. Nothing here contacts a webhook, a device or a database.
 */
import { planDigestRun } from '@learning-hub/core/platform-server/delivery-run'
import {
  DEFAULT_RETRY_POLICY,
  retrySchedule,
  totalWaitMs,
} from '@learning-hub/core/platform-server/retry'
import {
  SYSTEM_ROUTES,
  publicSystemRoutes,
  isSystemRoute,
} from '@learning-hub/core/platform-server/system'
import { bootDbLine } from '@learning-hub/core/platform-server/entry'
import { pushLogLine } from '@learning-hub/core/platform-server/delivery-run'
import { routeManifest } from '@learning-hub/core/platform-server/manifest'
import {
  probeLiveness,
  probeOrigin,
  probePolicy,
  probePush,
  probeRetry,
  probeRoute,
  refusalRows,
} from '@learning-hub/core/platform-server/probes'
import { appRouteTable } from '../src/server/platform/app-route-table'

const now = new Date('2026-12-03T05:00:00.000Z')

const plan = planDigestRun({
  now,
  week: { reviews: 42, xp: 1290.5, focusMinutes: 310, trees: 3, trueRetention: 83.4 },
  targets: [
    {
      event: 'weekly-digest',
      url: 'https://hooks.example.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX',
    },
    {
      event: 'weekly-digest',
      url: 'https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz',
    },
  ],
  env: {},
})

export const digestStatus = {
  ok: true,
  generatedAt: now.toISOString(),
  plan: {
    window: plan.window,
    summary: plan.summary,
    pushBody: plan.pushBody,
    plan: plan.plan,
    subscribers: plan.subscribers.map((s) => ({
      id: s.id,
      eventType: s.eventType,
      critical: s.critical,
    })),
    delivery: { targets: plan.delivery.targets, skipped: plan.delivery.skipped },
    retry: plan.retry,
  },
  targets: { configured: 2, ignored: 0 },
  devices: {
    total: 1,
    endpoints: ['https://updates.push.services.mozilla.com/wpush/v2/gAAAAABm-example-endpoint'],
  },
  failedReads: [],
  ledger: {
    records: 12,
    lastRunAt: '2026-11-26T05:00:00.000Z',
    delivered: 9,
    givenUp: 1,
    awaitingRetry: 2,
    dueRetries: 2,
  },
}

export const deliveries = {
  ok: true,
  generatedAt: now.toISOString(),
  records: [
    {
      id: 'rec-1',
      at: '2026-11-26T05:00:02.000Z',
      target: 'sub-1f4a9c02',
      attempt: 1,
      status: 200,
      outcome: 'delivered',
    },
    {
      id: 'rec-2',
      at: '2026-11-26T05:00:03.000Z',
      target: 'sub-8b21d7e4',
      attempt: 2,
      status: 503,
      outcome: 'retry',
      reason: 'retryable status',
      nextAttemptAt: Date.parse('2026-12-03T05:05:00.000Z'),
    },
    {
      id: 'rec-3',
      at: '2026-11-26T05:00:04.000Z',
      target: 'sub-8b21d7e4',
      attempt: 5,
      status: 404,
      outcome: 'give-up',
      message: 'endpoint returned 404 Not Found',
    },
  ],
  dueRetries: ['sub-8b21d7e4'],
  push: {
    devices: 1,
    endpoints: ['https://updates.push.services.mozilla.com/wpush/v2/gAAAAABm-example-endpoint'],
    notifications: [
      {
        title: 'Learning HUB weekly digest',
        body: '42 reviews, 1,290.5 XP this week',
        decision: 'deliver',
        createdAt: '2026-11-26T05:00:05.000Z',
      },
      {
        title: 'Learning HUB weekly digest',
        body: '31 reviews, 940 XP this week',
        decision: 'suppress_quiet_hours',
        createdAt: '2026-11-19T05:00:05.000Z',
      },
    ],
  },
}

export const serverSurface = {
  ok: true,
  config: {
    url: 'http://127.0.0.1:4317',
    host: '127.0.0.1',
    port: 4317,
    hostSource: 'default',
    portSource: 'env:LEARNING_HUB_PORT',
    exposed: false,
    warnings: [],
  },
  bindWarning: null,
  areas: {
    sizes: [
      { area: 'system', routes: 6 },
      { area: 'content', routes: 24 },
      { area: 'study', routes: 18 },
    ],
    shadows: [],
    empty: [],
  },
  composition: {
    pure: true,
    exports: 31,
    violations: 0,
    line: 'apps/server/src/routes.ts re-exports 31 routes, 0 violations',
  },
  parity: {
    atParity: false,
    gaps: 2,
    unique: 1,
    lines: [
      'gap: GET /api/world/state (server only)',
      'unique: POST /api/platform/digest (app only)',
    ],
  },
  policy: {
    keys: ['managed.channel', 'managed.paused', 'install.allowed'],
    managed: { channelPinned: false, paused: false },
    channel: 'stable',
    installAllowed: true,
  },
  db: { path: 'data/learning-hub.db', bootLine: 'db ready at data/learning-hub.db' },
}

const schedule = retrySchedule(DEFAULT_RETRY_POLICY)

export const platformServerReport = {
  measuredAt: now.toISOString(),
  server: {
    name: 'learning-hub-server',
    version: '0.9.0',
    config: {
      host: '127.0.0.1',
      port: 4317,
      hostSource: 'default',
      portSource: 'env:LEARNING_HUB_PORT',
      loopback: true,
      exposed: false,
      baseUrl: 'http://127.0.0.1:4317',
      warnings: [],
    },
    health: { status: 'ok', dbPath: 'data/learning-hub.db' },
    liveness: { ok: true },
  },
  digest: {
    windowMs: 604800000,
    window: plan.window,
    plan: {
      targets: plan.delivery.targets,
      skipped: plan.delivery.skipped,
      fatalOnFailure: plan.delivery.fatalOnFailure,
      subscriberCount: plan.subscribers.length,
    },
    subscribers: plan.subscribers.map((s) => ({ id: s.id, endpoint: 'hooks.example.com' })),
  },
  delivery: {
    timeoutMs: 10000,
    retryPolicy: {
      maxAttempts: DEFAULT_RETRY_POLICY.maxAttempts,
      baseDelayMs: DEFAULT_RETRY_POLICY.baseDelayMs,
      maxDelayMs: DEFAULT_RETRY_POLICY.maxDelayMs,
      retryableStatuses: [408, 429, 500, 502, 503, 504],
    },
    retrySchedule: schedule,
    totalWaitMs: totalWaitMs(DEFAULT_RETRY_POLICY),
    outcomes: [
      { status: 200, decision: { kind: 'delivered' } },
      { status: 429, decision: { kind: 'retry', delayMs: schedule[0] } },
      { status: 503, decision: { kind: 'retry', delayMs: schedule[0] } },
      { status: 404, decision: { kind: 'give-up', reason: 'not-retryable' } },
    ],
    redirectStatusIsDelivery: false,
  },
  push: {
    configured: false,
    subject: 'mailto:ops@example.com',
    defaultSubject: 'mailto:admin@localhost',
  },
  guard: {
    allowedHosts: [],
    allowedOrigins: ['http://localhost:3000'],
    extensionIds: [],
    tokenConfigured: true,
    verdicts: [
      { label: 'Same-origin page request', verdict: { ok: true } },
      {
        label: 'Request from an unlisted origin',
        verdict: { ok: false, status: 403, reason: 'origin not allowed' },
      },
      {
        label: 'Request with no token',
        verdict: { ok: false, status: 401, reason: 'missing bearer token' },
      },
    ],
  },
  routes: {
    systemRoutes: SYSTEM_ROUTES.map((r) => ({ method: r.method, path: r.path, auth: r.auth })),
    publicSystemRoutes: publicSystemRoutes().map((r) => r.path),
    manifest: routeManifest(SYSTEM_ROUTES),
    authenticatedPaths: [
      '/api/world/state',
      '/api/capture/organize/digest',
      '/api/platform/digest',
    ],
    duplicateKeys: [],
    counts: { system: 6, content: 24, study: 18 },
    notFound: '{"error":{"code":"not_found","message":"No route for this path"}}',
  },
  http: {
    maxBodyBytes: 1048576,
    exampleError: { error: { code: 'invalid_body', message: 'Request body is not valid JSON' } },
  },
  redaction: {
    rule: 'webhook URLs are reported by host only; every secret fragment is stripped',
    fragmentsPerSubscriber: [2, 1],
  },
}

/* -------------------------------------------------------------------------- */
/* Lane B's probe section: same inputs the handler uses, same rule functions.  */
/* -------------------------------------------------------------------------- */

const probePath = '/api/platform/server-surface'
const probeMethod = 'GET'
const probeStatus = 503
const guardHost = '127.0.0.1:4317'
const probeOriginValue = `http://${guardHost}`

export async function buildProbePayload() {
  const table = await appRouteTable()
  // Same shape as `probes` in src/server/handlers/diagnostics/platform-server/route.ts. The blocks
  // below the handler fills from the environment (exposure, boot) get a loopback, token-set server
  // here, so no warning shows and the panel's own text is what is photographed. S40: these four
  // (exposure, boot, systemRoute, digest.filter) were missing, and push.logLine, so the panel threw
  // on `probes.exposure.exposed` and no shell was written.
  const probePush_ = probePush()
  const probes = {
    digest: {
      filter: {
        subscriber: 'a subscriber that wants only critical events',
        reason: 'severity routine is below critical',
        matched: 1,
      },
    },
    exposure: {
      exposed: false,
      host: '127.0.0.1',
      port: 4317,
      hasToken: true,
      allowUnauthenticated: false,
      warning: null,
    },
    boot: {
      dbPath: '/var/lib/learning-hub/hub.db',
      line: bootDbLine('/var/lib/learning-hub/hub.db'),
    },
    systemRoute: {
      method: probeMethod,
      path: probePath,
      isSystem: isSystemRoute(probeMethod, probePath),
      publicWithoutToken: publicSystemRoutes().some(
        (route) => route.method === probeMethod && route.path === probePath,
      ),
    },
    route: table ? probeRoute(table.routes, probeMethod, probePath) : null,
    routeTable: table
      ? { files: table.files, entries: table.routes.length, dynamic: table.dynamic }
      : null,
    asked: { path: probePath, method: probeMethod, status: probeStatus, origin: probeOriginValue },
    liveness: probeLiveness([
      { method: 'GET', url: '/healthz' },
      { method: 'GET', url: '/healthz?probe=1' },
      { method: 'POST', url: '/healthz' },
      { method: 'GET', url: '/health' },
    ]),
    origin: probeOrigin(probeOriginValue, guardHost),
    retry: probeRetry(probeStatus),
    refusals: refusalRows(),
    push: { ...probePush_, logLine: pushLogLine(probePush_.mixedRun.sent) },
    policy: probePolicy(),
  }
  return { probes }
}

export const PROBE_QUERY_KEY = [
  'diagnostics',
  'platform-server',
  'probe',
  probePath,
  probeMethod,
  String(probeStatus),
  '',
] as const

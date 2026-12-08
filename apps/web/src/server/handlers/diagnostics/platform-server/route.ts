/**
 * /api/diagnostics/platform-server — what this server would do, from the rules it decides with.
 *
 * The question a maintainer asks before a digest goes out is not "what is the config file"; it is
 * "which subscribers will hear about this, which are skipped and why, would a failed endpoint be
 * retried, is push configured at all, and is the route table the server believes in the one it
 * actually serves". Each of those is a decision `packages/core/src/platform-server` already states
 * as a pure rule. This handler is the place those rules meet this machine's real environment, so
 * the answer is about this deployment rather than about the code in general.
 *
 * What is real here and what is not, stated because a diagnostics screen that invents data is worse
 * than no screen:
 *
 * - Real: the resolved host and port and which source won, the guard configuration, the webhook
 *   subscribers from `LEARNING_HUB_WEBHOOKS`, whether push has a VAPID pair, the system routes and
 *   their auth tiers, and the digest window computed from the current instant.
 * - Not real: no webhook is contacted and no digest is sent. The retry and delivery answers are
 *   "what would happen if that endpoint answered this status", which is exactly the question the
 *   policy exists to answer and cannot be answered by asking a live subscriber.
 *
 * Secrets: webhook URLs can carry a token in the path or query. They are reported by the log prefix
 * `endpointLogPrefix` keeps and never in full, and every fragment `secretFragments` names is
 * stripped from the output, so this screen cannot become the way a webhook secret leaks.
 *
 * Where this surface stops, so the next reader starts from a list rather than from a diff:
 *
 * - `acceptsField` (delivery-plan) builds a subscriber's own payload filter. It is not the policy
 *   rule this screen answers elsewhere: a subscriber filter decides whether one subscriber hears
 *   one event, and the policy list decides which install settings are accepted. Nothing built one,
 *   so the plan's `rejected-by-filter` reason could never appear; it is wired below so that reason
 *   on the screen is real.
 * - `pushLogLine` (delivery-run) and `isSystemRoute` (system) have no question on this screen yet.
 *   They get wired where a question already exists, or they stay named as unwired rather than
 *   given a question nobody asks.
 * - `DB_SEARCH_DEPTH` (system) is a constant nothing reads. That is a finding about the module, not
 *   a surface to build here.
 * - `plannerDayStoreRepo` and migration 525 remain in packages/db with nothing reading them: the
 *   table exists, and the handler that would have used it was deleted because it described an
 *   endpoint that never existed. If /api/planner/day-store is built, it starts from that repo.
 */
import {
  resolveServerConfig,
  baseUrl,
  isLoopback,
  ServerConfigError,
} from '@learning-hub/core/platform-server/config-policy'
import {
  isPushConfigured,
  vapidSubject,
  endpointLogPrefix,
  DEFAULT_VAPID_SUBJECT,
} from '@learning-hub/core/platform-server/push'
import {
  acceptsField,
  planDelivery,
  type Subscriber,
} from '@learning-hub/core/platform-server/delivery-plan'
import {
  afterAttempt,
  retrySchedule,
  totalWaitMs,
  DEFAULT_RETRY_POLICY,
} from '@learning-hub/core/platform-server/retry'
import { digestWindow, DIGEST_WINDOW_MS } from '@learning-hub/core/platform-server/digest'
import { pushLogLine } from '@learning-hub/core/platform-server/delivery-run'
import { checkRequest, type GuardRequestLike } from '@learning-hub/core/platform-server/verdict'
import { readGuardConfig } from '@learning-hub/core/platform-server/guard'
import {
  bootDbLine,
  exposedBindWarning,
  healthPayload,
  livenessPayload,
  SERVER_NAME,
  SERVER_VERSION,
} from '@learning-hub/core/platform-server/entry'
import {
  SYSTEM_ROUTES,
  isSystemRoute,
  publicSystemRoutes,
} from '@learning-hub/core/platform-server/system'
import {
  duplicateRouteKeys,
  routeCounts,
  notFoundMessage,
} from '@learning-hub/core/platform-server/routing'
import { routeManifest, authenticatedPaths } from '@learning-hub/core/platform-server/manifest'
import { MAX_BODY_BYTES, errorEnvelope } from '@learning-hub/core/platform-server/http'
import {
  secretFragments,
  REDACTED,
  DELIVERY_TIMEOUT_MS,
  isRedirectStatus,
} from '@learning-hub/core/platform-server/delivery'
import {
  probeLiveness,
  probeOrigin,
  probePolicy,
  probePush,
  probeRetry,
  probeRoute,
  refusalRows,
} from '@learning-hub/core/platform-server/probes'
import { appRouteTable } from '@/server/platform/app-route-table'
import { withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

/**
 * A webhook as this screen may print it: scheme and host only.
 *
 * `endpointLogPrefix` truncates for a log line, but 48 characters can still be the whole of a short
 * URL, and a webhook URL carries its secret in the path or the query. So the host is all that is
 * shown, and `secretFragments` counts what was withheld rather than printing any of it.
 */
function safeEndpoint(url: string): string {
  try {
    return endpointLogPrefix(new URL(url).host)
  } catch {
    return '(not a URL)'
  }
}

/** Webhook subscribers as the server's own digest reads them: one per URL, all event types. */
function subscribersFrom(raw: string | undefined): Subscriber[] {
  return (raw ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean)
    .map((_, index) => ({ id: `webhook-${index + 1}`, eventType: '*' }))
}

/** The three requests a maintainer actually wants a verdict on, written as the guard sees them. */
function sampleRequests(host: string): Array<{ label: string; request: GuardRequestLike }> {
  return [
    {
      label: 'a same-origin GET from the app',
      request: {
        method: 'GET',
        url: '/api/diagnostics/platform-server',
        host,
        origin: `http://${host}`,
        secFetchSite: 'same-origin',
        authorization: null,
      },
    },
    {
      label: 'a cross-site POST with a token',
      request: {
        method: 'POST',
        url: '/api/review/grade',
        host,
        origin: 'https://not-this-app.example',
        secFetchSite: 'cross-site',
        authorization: 'Bearer configured-token',
        contentType: 'application/json',
        hasBody: true,
      },
    },
    {
      label: 'a JSON POST with the wrong content type',
      request: {
        method: 'POST',
        url: '/api/review/grade',
        host,
        origin: `http://${host}`,
        secFetchSite: 'same-origin',
        authorization: 'Bearer configured-token',
        contentType: 'text/plain',
        hasBody: true,
      },
    },
  ]
}

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  const env = process.env

  // The probe inputs. Each default answers a real question without the reader typing anything:
  // this unit's own surface route, a transient failure, and this machine's own origin.
  const asked = new URL(req.url).searchParams
  const probePath = asked.get('path')?.trim() || '/api/platform/server-surface'
  const probeMethod = (asked.get('method')?.trim() || 'GET').toUpperCase()
  const askedStatus = Number.parseInt(asked.get('status')?.trim() || '503', 10)
  const probeStatus = Number.isFinite(askedStatus) ? askedStatus : 503

  let config
  try {
    config = resolveServerConfig({
      hostEnv: env.LEARNING_HUB_HOST,
      portEnv: env.LEARNING_HUB_PORT,
    })
  } catch (error) {
    // A malformed port or host is a real answer to this screen, not a 500: report it as the verdict.
    if (error instanceof ServerConfigError) {
      return Response.json(
        errorEnvelope(error.message, { field: error.field, value: error.value }),
        { status: 500 },
      )
    }
    throw error
  }

  const guardConfig = readGuardConfig(env)
  const subscribers = subscribersFrom(env.LEARNING_HUB_WEBHOOKS)
  const plan = planDelivery(subscribers, { type: 'weekly-digest', payload: {} })
  // A subscriber that asks only for critical events, against a routine one. Without this the plan
  // can only ever skip on event type, so the screen would explain a reason that never happens.
  const filterDemo = planDelivery(
    [
      {
        id: 'a subscriber that wants only critical events',
        eventType: '*',
        accepts: acceptsField('severity', 'critical'),
      },
    ],
    { type: 'weekly-digest', payload: { severity: 'routine' } },
  )
  const now = new Date()
  const window = digestWindow(now)
  const retryOutcomes = [503, 404].map((status) => ({ status, decision: afterAttempt(status, 1) }))
  const guardHost = `${config.host}:${config.port}`
  const verdicts = sampleRequests(guardHost).map((sample) => ({
    label: sample.label,
    verdict: checkRequest(sample.request, guardConfig),
  }))
  const manifest = routeManifest(
    SYSTEM_ROUTES.map((route) => ({ method: route.method, path: route.path })),
  )
  const systemRoutes = SYSTEM_ROUTES.map((route) => ({
    method: route.method,
    path: route.path,
    auth: route.auth,
  }))

  // The table the app actually serves, read from the route files this build ships. Null in a
  // runtime with no filesystem, and the screen says so rather than claiming every path is a miss.
  // The warning this process prints when it is reachable from another machine and has no token.
  // Only meaningful for a widened bind: a loopback bind cannot be reached from off the box, so the
  // screen says that instead of printing a warning that would never fire.
  const hasToken = Boolean(env.LEARNING_HUB_API_TOKEN)
  const allowUnauthenticated = env.LEARNING_HUB_ALLOW_UNAUTHENTICATED === '1'
  // Not gated on the bind any more (#7810): with no token the server refuses to start wherever it was
  // told to listen, so a loopback bind is just as unable to serve and the panel says so.
  const bindWarning = exposedBindWarning({ allowUnauthenticated, hasToken })

  const table = await appRouteTable()
  const probeOriginValue = asked.get('origin')?.trim() || `http://${guardHost}`

  return Response.json({
    measuredAt: now.toISOString(),
    server: {
      name: SERVER_NAME,
      version: SERVER_VERSION,
      config: {
        host: config.host,
        port: config.port,
        hostSource: config.hostSource,
        portSource: config.portSource,
        loopback: isLoopback(config.host),
        exposed: config.exposed,
        baseUrl: baseUrl(config),
        warnings: config.warnings,
      },
      health: healthPayload({
        uptimeSeconds: Math.round(process.uptime()),
        dbPath: env.LEARNING_HUB_DB ?? '(unset)',
      }),
      liveness: livenessPayload(),
    },
    digest: {
      windowMs: DIGEST_WINDOW_MS,
      window,
      plan: {
        targets: plan.targets.map((target) => target.id),
        skipped: plan.skipped,
        fatalOnFailure: plan.fatalOnFailure,
        subscriberCount: subscribers.length,
      },
      subscribers: subscribers.map((subscriber, index) => ({
        id: subscriber.id,
        endpoint: safeEndpoint((env.LEARNING_HUB_WEBHOOKS ?? '').split(',')[index]?.trim() ?? ''),
      })),
    },
    delivery: {
      timeoutMs: DELIVERY_TIMEOUT_MS,
      retryPolicy: DEFAULT_RETRY_POLICY,
      retrySchedule: retrySchedule(),
      totalWaitMs: totalWaitMs(),
      outcomes: retryOutcomes,
      redirectStatusIsDelivery: isRedirectStatus(302),
    },
    push: {
      configured: isPushConfigured(env),
      subject: vapidSubject(env),
      defaultSubject: DEFAULT_VAPID_SUBJECT,
    },
    guard: {
      allowedHosts: guardConfig.allowedHosts,
      allowedOrigins: guardConfig.allowedOrigins,
      extensionIds: guardConfig.extensionIds,
      tokenConfigured: Boolean(guardConfig.token),
      verdicts,
    },
    routes: {
      systemRoutes,
      publicSystemRoutes: publicSystemRoutes().map((route) => route.path),
      manifest: {
        entries: manifest.entries,
        matcherCount: manifest.matcherCount,
        counts: manifest.counts,
      },
      authenticatedPaths: authenticatedPaths(manifest, Boolean(guardConfig.token)),
      duplicateKeys: duplicateRouteKeys(
        SYSTEM_ROUTES.map((route) => ({ method: route.method, path: route.path })),
      ),
      counts: routeCounts(
        SYSTEM_ROUTES.map((route) => ({ method: route.method, path: route.path })),
      ),
      notFound: notFoundMessage('GET', new URL('http://127.0.0.1/nope')),
    },
    http: {
      maxBodyBytes: MAX_BODY_BYTES,
      exampleError: errorEnvelope('request body too large', { maxBytes: MAX_BODY_BYTES }),
    },
    probes: {
      digest: {
        filter: {
          subscriber: filterDemo.skipped[0]?.id ?? null,
          reason: filterDemo.skipped[0]?.reason ?? null,
          matched: filterDemo.targets.length,
        },
      },
      exposure: {
        exposed: config.exposed,
        host: config.host,
        port: config.port,
        hasToken,
        allowUnauthenticated,
        warning: bindWarning,
      },
      boot: {
        dbPath: env.LEARNING_HUB_DB ?? '(unset)',
        line: bootDbLine(env.LEARNING_HUB_DB ?? '(unset)'),
      },
      route: table ? probeRoute(table.routes, probeMethod, probePath) : null,
      routeTable: table
        ? { files: table.files, entries: table.routes.length, dynamic: table.dynamic }
        : null,
      asked: {
        path: probePath,
        method: probeMethod,
        status: probeStatus,
        origin: probeOriginValue,
      },
      liveness: probeLiveness([
        { method: 'GET', url: '/healthz' },
        { method: 'GET', url: '/healthz?probe=1' },
        { method: 'POST', url: '/healthz' },
        { method: 'GET', url: '/health' },
      ]),
      origin: probeOrigin(probeOriginValue, guardHost),
      retry: probeRetry(probeStatus),
      refusals: refusalRows(),
      push: { ...probePush(), logLine: pushLogLine(probePush().mixedRun.sent) },
      systemRoute: {
        method: probeMethod,
        path: probePath,
        isSystem: isSystemRoute(probeMethod, probePath),
        publicWithoutToken: publicSystemRoutes().some(
          (route) => route.method === probeMethod && route.path === probePath,
        ),
      },
      policy: probePolicy(),
    },
    redaction: {
      // The screen never prints a webhook URL; this is the rule that keeps it that way.
      rule: `every fragment secretFragments() names is replaced with ${REDACTED}`,
      fragmentsPerSubscriber: subscribers.map(
        (_, index) =>
          secretFragments((env.LEARNING_HUB_WEBHOOKS ?? '').split(',')[index]?.trim() ?? '').length,
      ),
    },
  })
})

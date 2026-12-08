/**
 * /api/v1/telemetry/crash — where a browser crash report arrives, on the app's own origin.
 *
 * The seam posts here and carries no DSN of its own. A DSN in the client bundle is a write key
 * handed to every visitor, and a public build-time endpoint variable is one more thing to get wrong
 * at deploy. This route forwards server-side with `GLITCHTIP_DSN`, which never leaves the server, so
 * a deployment needs nothing reachable beyond itself: no worker, no CORS, no public variable.
 *
 * It answers 204 for every outcome. A telemetry endpoint that errors is worse than one that is
 * absent: the client already holds its own report when a send fails, and a 4xx or 5xx here would
 * turn a collector problem into a client problem. With no DSN the report is dropped quietly, and
 * `TELEMETRY_OFF` closes the route the same way.
 *
 * What it forwards is the payload the seam already sanitised, through core's own event builder, so
 * the redaction rules are the ones the rest of the tree uses rather than a second copy.
 */
import { z } from 'zod'
import {
  eventFromCrashPayload,
  parseTelemetryConfig,
  sendErrorEvent,
  type TelemetryFetch,
} from '@learning-hub/core/telemetry'
import { withRoute } from '@/lib/api'
import { clientAddress, clientKey } from '@/server/public-limits'

export const access = { public: true, scope: 'public' } as const

/** A crash payload is small. Anything larger is not one, and is dropped before it is parsed. */
const MAX_BODY_BYTES = 64 * 1024

/** One client in a crash loop is one report; the worker applies the same shape of limit. */
const RATE_LIMIT = { perWindow: 30, windowMs: 60_000 } as const

const payloadSchema = z
  .object({
    errorName: z.string().min(1).max(200),
    errorMessage: z.string().max(2_000).default(''),
    stack: z.string().max(20_000).optional(),
    component: z.string().max(200).optional(),
    appVersion: z.string().min(1).max(100),
    platform: z.string().max(40),
    deviceAbi: z.string().max(200).optional(),
    breadcrumbs: z
      .array(z.record(z.string().max(64), z.unknown()))
      .max(20)
      .optional(),
    timestamp: z.union([z.number(), z.string().max(40)]).optional(),
  })
  .strict()

type CrashPayload = z.infer<typeof payloadSchema>

const serverFetch: TelemetryFetch = (url, init) => fetch(url, init)

/** Per-process, per-address: a crash loop from one client is not a reason to flood the collector. */
const hits = new Map<string, { count: number; since: number }>()

function withinRateLimit(address: string, now: number): boolean {
  const entry = hits.get(address)
  if (!entry || now - entry.since >= RATE_LIMIT.windowMs) {
    hits.set(address, { count: 1, since: now })
    if (hits.size > 500) {
      for (const [key, value] of hits) {
        if (now - value.since >= RATE_LIMIT.windowMs) hits.delete(key)
      }
    }
    return true
  }
  if (entry.count >= RATE_LIMIT.perWindow) return false
  entry.count += 1
  return true
}

/**
 * The bucket this request counts under.
 *
 * Not `x-forwarded-for`'s first hop: a caller writes that one itself, and a limiter keyed on it is
 * a limiter any client can step around by prepending an address of its own. `clientAddress` is the
 * repo's reader for this - it takes the rightmost hop the install does not trust, and reads the
 * header at all only when a proxy is configured (`TRUSTED_PROXIES`) - and `clientKey` gives the
 * shared bucket when the install cannot tell callers apart. See `server/public-limits.ts`.
 */
function keyOf(req: Request): string {
  return clientKey(clientAddress(req))
}

async function readPayload(req: Request): Promise<CrashPayload | null> {
  const declared = Number(req.headers.get('content-length') ?? 0)
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null
  let text: string
  try {
    text = await req.text()
  } catch {
    return null
  }
  if (text.length > MAX_BODY_BYTES) return null
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  const parsed = payloadSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}

function forward(payload: CrashPayload): void {
  const config = parseTelemetryConfig(process.env, process.env.LH_APP_VERSION ?? '')
  const glitchTip = config.off ? null : config.glitchTip
  if (!glitchTip) return

  const timestamp = Number(payload.timestamp)
  const event = eventFromCrashPayload(
    {
      ...payload,
      timestamp: Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now(),
    },
    { release: glitchTip.release, environment: glitchTip.environment },
  )
  void sendErrorEvent(glitchTip.dsn, event, serverFetch, { timeoutMs: 2000 })
}

export const POST = withRoute(async (req: Request) => {
  if (!withinRateLimit(keyOf(req), Date.now())) return new Response(null, { status: 204 })
  const payload = await readPayload(req)
  if (payload) {
    // The route's contract is 204 for every outcome, so a builder that throws on a payload shape
    // this schema let through is still a dropped report, not a 500 the client has to handle.
    try {
      forward(payload)
    } catch {
      // dropped quietly, by design
    }
  }
  return new Response(null, { status: 204 })
})

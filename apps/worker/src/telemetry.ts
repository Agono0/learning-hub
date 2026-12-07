/**
 * Cloudflare Worker Crash Telemetry Proxy to GlitchTip.
 *
 * Receives automated crash reports from Learning HUB clients (web, desktop, Android),
 * sanitizes sensitive tokens & paths, derives a deterministic crash fingerprint, enforces rate
 * limits per IP, and forwards one error event to a self-hosted GlitchTip.
 *
 * The sink used to be GitHub Issues. That needed a token with write access to the repository, put
 * every crash in public issue text, and made a support tool part of the release record. GlitchTip
 * takes a write-only DSN instead, and nothing here can read back what it stored.
 */
import { z } from 'zod'
import {
  buildErrorEvent,
  parseTelemetryConfig,
  sendErrorEvent,
  type TelemetryFetch,
} from '@learning-hub/core/telemetry'
import { redactTokenRuns } from '@learning-hub/core/logging/scrub'
import { stripCrashSecrets } from '@learning-hub/core/platform-telemetry'
import { readBytesCapped } from './body'

/**
 * The worker's own fetch, as the transport port expects it. Injected rather than imported so the
 * transport module stays runtime-neutral.
 */
const workerFetch: TelemetryFetch = (url, init) => fetch(url, init)

// ─── Crash Report Schema ────────────────────────────────────────────────────

export const crashPlatformSchema = z.enum(['android', 'windows', 'web', 'other'])
export type CrashPlatform = z.infer<typeof crashPlatformSchema>

/** Field bounds (characters). Assumed sane limits for a crash report, not measured from clients. */
export const CRASH_LIMITS = {
  errorName: 120,
  errorMessage: 2000,
  stack: 16000,
  component: 200,
  appVersion: 64,
  deviceAbi: 64,
  timestamp: 64,
  breadcrumbs: 50,
  breadcrumbText: 500,
  /** Hard cap on the request body, counted in streamed bytes before decoding. */
  bodyBytes: 64 * 1024,
} as const

export const breadcrumbSchema = z.union([
  z.string().max(CRASH_LIMITS.breadcrumbText),
  z
    .record(z.string().max(64), z.unknown())
    .refine(
      (o) => JSON.stringify(o).length <= CRASH_LIMITS.breadcrumbText * 2,
      'breadcrumb too large',
    ),
])
export type Breadcrumb = z.infer<typeof breadcrumbSchema>

export const crashReportSchema = z.object({
  errorName: z.string().min(1, 'errorName is required').max(CRASH_LIMITS.errorName),
  errorMessage: z.string().max(CRASH_LIMITS.errorMessage).default(''),
  stack: z.string().max(CRASH_LIMITS.stack).optional().default(''),
  component: z.string().max(CRASH_LIMITS.component).optional(),
  appVersion: z.string().min(1, 'appVersion is required').max(CRASH_LIMITS.appVersion),
  platform: crashPlatformSchema,
  deviceAbi: z.string().max(CRASH_LIMITS.deviceAbi).optional(),
  breadcrumbs: z.array(breadcrumbSchema).max(CRASH_LIMITS.breadcrumbs).optional().default([]),
  timestamp: z
    .union([z.string().max(CRASH_LIMITS.timestamp), z.number()])
    .optional()
    .default(() => new Date().toISOString()),
})
export type CrashReport = z.infer<typeof crashReportSchema>

// ─── Sanitization Helper ────────────────────────────────────────────────────

/**
 * Strips credentials, secrets and user paths. The rules live in core now, so the proxy, the web
 * seam and the contract cannot drift apart; this function is the proxy's thin name for them.
 */
export function sanitizeText(raw: string): string {
  if (!raw) return ''
  // Core's secret and path rules produce the labels this route has always sent. The token-run
  // rules add the PEM block and the long-run floors the worker used to carry on its own.
  return redactTokenRuns(stripCrashSecrets(String(raw)))
}

/**
 * Deeply sanitizes all text fields within a CrashReport object.
 */
export function sanitizeCrashReport(report: CrashReport): CrashReport {
  const sanitizedBreadcrumbs = (report.breadcrumbs || []).map((b) => {
    if (typeof b === 'string') {
      return sanitizeText(b)
    }
    const cleanObj: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(b)) {
      if (typeof v === 'string') {
        cleanObj[k] = sanitizeText(v)
      } else if (v && typeof v === 'object') {
        try {
          cleanObj[k] = JSON.parse(sanitizeText(JSON.stringify(v)))
        } catch {
          cleanObj[k] = v
        }
      } else {
        cleanObj[k] = v
      }
    }
    return cleanObj
  })

  const timestampStr =
    typeof report.timestamp === 'number'
      ? new Date(report.timestamp).toISOString()
      : sanitizeText(String(report.timestamp))

  return {
    ...report,
    errorName: sanitizeText(report.errorName),
    appVersion: sanitizeText(report.appVersion),
    deviceAbi: report.deviceAbi ? sanitizeText(report.deviceAbi) : undefined,
    errorMessage: sanitizeText(report.errorMessage),
    stack: sanitizeText(report.stack || ''),
    component: report.component ? sanitizeText(report.component) : undefined,
    breadcrumbs: sanitizedBreadcrumbs,
    timestamp: timestampStr,
  }
}

// ─── Deterministic Crash Fingerprint ────────────────────────────────────────

/**
 * Normalizes an error message by stripping dynamic values (UUIDs, IDs, numbers, hex)
 * to group identical crash causes deterministically.
 */
export function normalizeMessage(rawMessage: string): string {
  let msg = sanitizeText(rawMessage)

  // Strip UUIDs
  msg = msg.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<uuid>')

  // Strip hex memory addresses / hashes: 0x1234abcd
  msg = msg.replace(/0x[0-9a-fA-F]+/g, '<hex>')

  // Strip common entity IDs: usr_*, item_*, raid_*, room_*, req_*
  msg = msg.replace(/\b(usr|item|raid|room|req|job|task)_[a-zA-Z0-9_-]+\b/g, '<id>')

  // Strip standalone numbers (line numbers, timestamps, port numbers, durations)
  msg = msg.replace(/\b\d+\b/g, '<num>')

  // Normalize whitespace & casing
  return msg.replace(/\s+/g, ' ').trim().toLowerCase()
}

/**
 * Computes deterministic SHA-256 hex string of errorName + normalized message.
 */
export async function computeCrashFingerprint(
  errorName: string,
  errorMessage: string,
): Promise<string> {
  const normName = errorName.trim().toLowerCase()
  const normMsg = normalizeMessage(errorMessage)
  const payload = `${normName}:${normMsg}`
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// ─── Rate Limiting (10 req / min / IP) ──────────────────────────────────────

interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitMap = new Map<string, RateLimitEntry>()

/**
 * Checks rate limit: max 10 requests per minute per IP.
 */
export function checkRateLimit(
  ip: string,
  limit = 10,
  windowMs = 60_000,
): { allowed: boolean; remaining: number; resetInMs: number } {
  const now = Date.now()

  // Periodic pruning if map grows large
  if (rateLimitMap.size > 1000) {
    for (const [k, v] of rateLimitMap.entries()) {
      if (now >= v.resetAt) rateLimitMap.delete(k)
    }
  }

  const current = rateLimitMap.get(ip)

  if (!current || now >= current.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: limit - 1, resetInMs: windowMs }
  }

  if (current.count >= limit) {
    return { allowed: false, remaining: 0, resetInMs: current.resetAt - now }
  }

  current.count += 1
  return { allowed: true, remaining: limit - current.count, resetInMs: current.resetAt - now }
}

/** Resets rate limits (useful for test suites). */
export function resetRateLimits(): void {
  rateLimitMap.clear()
}

/** Extracts client IP from standard Cloudflare / proxy headers. */
export function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1'
  )
}

// ─── Error sink ─────────────────────────────────────────────────────────────

/**
 * The worker's environment for the crash route. GlitchTip is the sink: there is no token here,
 * because the collector takes a write-only DSN and nothing on this side can read issues.
 */
export interface TelemetryEnv {
  GLITCHTIP_DSN?: string
  GLITCHTIP_ENVIRONMENT?: string
  GLITCHTIP_RELEASE?: string
}

// ─── HTTP Request Handler ───────────────────────────────────────────────────

function telemetryJsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: HeadersInit = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      ...extraHeaders,
    },
  })
}

/**
 * Reads a request body as UTF-8 text, counting bytes as they stream in. Returns null as soon as
 * the running total exceeds `maxBytes` (the rest of the stream is cancelled, never buffered).
 */
export async function readBodyCapped(request: Request, maxBytes: number): Promise<string | null> {
  const bytes = await readBytesCapped(request, maxBytes)
  return bytes === null ? null : new TextDecoder().decode(bytes)
}

/**
 * Handles POST /api/v1/telemetry/crash requests.
 */
export async function handleCrashTelemetry(request: Request, env: TelemetryEnv): Promise<Response> {
  // 1. Rate limiting: max 10 requests per minute per IP
  const ip = getClientIp(request)
  const rate = checkRateLimit(ip)

  if (!rate.allowed) {
    return telemetryJsonResponse(
      {
        error: 'Too Many Requests: rate limit exceeded (max 10 requests per minute)',
      },
      429,
      { 'Retry-After': String(Math.max(1, Math.ceil(rate.resetInMs / 1000))) },
    )
  }

  // 2. Read the body with a hard byte cap (counted while streaming, before it is buffered whole)
  const declared = Number(request.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > CRASH_LIMITS.bodyBytes) {
    return telemetryJsonResponse({ error: 'Payload too large' }, 413)
  }
  const text = await readBodyCapped(request, CRASH_LIMITS.bodyBytes)
  if (text === null) return telemetryJsonResponse({ error: 'Payload too large' }, 413)
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return telemetryJsonResponse({ error: 'Invalid JSON body' }, 400)
  }

  // 3. Validate Zod schema
  const parsed = crashReportSchema.safeParse(body)
  if (!parsed.success) {
    return telemetryJsonResponse(
      {
        error: 'Invalid crash report payload',
        details: parsed.error.issues,
      },
      400,
    )
  }

  // 4. Sanitize and compute deterministic fingerprint
  const sanitized = sanitizeCrashReport(parsed.data)
  const fingerprint = await computeCrashFingerprint(sanitized.errorName, sanitized.errorMessage)

  // 5. Forward to GlitchTip, which is the sink. A deployment with no DSN accepts the report and
  //    drops it: the client already decided to send, and a 5xx here would make it hold a crash it
  //    cannot fix. 202 says "received, not forwarded" without pretending it went somewhere.
  const config = parseTelemetryConfig({
    GLITCHTIP_DSN: env.GLITCHTIP_DSN,
    GLITCHTIP_ENVIRONMENT: env.GLITCHTIP_ENVIRONMENT,
    GLITCHTIP_RELEASE: env.GLITCHTIP_RELEASE,
  })
  if (!config.glitchTip) {
    return telemetryJsonResponse(
      { ok: true, forwarded: false, reason: 'GLITCHTIP_DSN is not configured', fingerprint },
      202,
    )
  }

  const event = buildErrorEvent({
    error: {
      name: sanitized.errorName,
      message: sanitized.errorMessage,
      stack: sanitized.stack,
    },
    platform: 'javascript',
    release: config.glitchTip.release || sanitized.appVersion,
    environment: config.glitchTip.environment,
    tags: {
      platform: sanitized.platform,
      ...(sanitized.component ? { component: sanitized.component } : {}),
    },
  })
  const sent = event
    ? await sendErrorEvent(config.glitchTip.dsn, event, workerFetch, { timeoutMs: 4000 })
    : false
  return telemetryJsonResponse({ ok: sent, forwarded: sent, fingerprint }, sent ? 200 : 502)
}

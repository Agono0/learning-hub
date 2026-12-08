/**
 * Umami collection payloads (spec 27.17, ENC-164 rule 4).
 *
 * The app posts to Umami's own collection endpoint (`POST {host}/api/send`) instead of loading the
 * tracker script, for three reasons: the consent setting can stop the request before it exists
 * rather than after a script has loaded, there is no third-party script in the page, and the
 * payload is built here where the PII rule can be enforced on every field.
 *
 * The shape is Umami v3's (`src/app/api/send/request-schema.ts`): `{ type, payload }`, where a
 * pageview is an event with no `name`, a custom event carries `name` and `data`, and vitals are a
 * `performance` payload. Limits enforced below are the ones that server validates, so a call site
 * cannot produce a 400.
 *
 * Pure, no I/O. Nothing here reads a URL, a cookie or a setting.
 */

/** The events this app sends. A closed union: a typo cannot invent a new event. */
export const UMAMI_EVENTS = [
  'signup.completed',
  'session.started',
  'deck.created',
  'ingest.completed',
  'review.session.ended',
  'exam.submitted',
  'subscription.changed',
  'share.created',
] as const

export type UmamiEventName = (typeof UMAMI_EVENTS)[number]

export const UMAMI_LIMITS = {
  /** Event names: Umami's documented limit. */
  name: 50,
  /** String values in `data`. */
  string: 500,
  /** Properties per event. */
  properties: 50,
  /** Decimal places Umami keeps. */
  precision: 4,
} as const

export type UmamiValue = string | number | boolean

export interface UmamiContext {
  /** Origin of the Umami instance, no trailing slash. */
  host: string
  websiteId: string
  hostname: string
  language?: string
  screen?: string
  referrer?: string
  /** The app's public id for a signed-in person, or a random per-device id. Never an email. */
  distinctId?: string
}

export interface UmamiPayload {
  type: 'event' | 'performance'
  payload: Record<string, unknown>
}

/**
 * A path with everything that could carry content removed: no query, no hash, and id-shaped
 * segments replaced with `:id`. `/cards/9f2a…` becomes `/cards/:id`, which is the same string the
 * server uses for its route timing.
 */
export function normalizePath(raw: string, maxLength = 300): string {
  let path = raw.split('#')[0] ?? ''
  path = path.split('?')[0] ?? ''
  const segments = path.split('/').map((segment) => {
    if (!segment) return segment
    if (/^[0-9]+$/.test(segment)) return ':id'
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment))
      return ':id'
    if (/^[0-9a-f]{16,}$/i.test(segment)) return ':id'
    if (segment.length > 64) return ':id'
    return segment
  })
  const joined = segments.join('/') || '/'
  return joined.slice(0, maxLength)
}

/** Round to Umami's precision and drop anything that is not a plain value. */
export function eventData(
  data: Record<string, UmamiValue | null | undefined>,
): Record<string, UmamiValue> {
  const out: Record<string, UmamiValue> = {}
  let count = 0
  for (const [rawKey, rawValue] of Object.entries(data)) {
    if (count >= UMAMI_LIMITS.properties) break
    if (rawValue === null || rawValue === undefined) continue
    const key = rawKey.slice(0, 64)
    if (typeof rawValue === 'number') {
      if (!Number.isFinite(rawValue)) continue
      out[key] = Math.round(rawValue * 10 ** UMAMI_LIMITS.precision) / 10 ** UMAMI_LIMITS.precision
    } else if (typeof rawValue === 'boolean') {
      out[key] = rawValue
    } else {
      out[key] = String(rawValue).slice(0, UMAMI_LIMITS.string)
    }
    count += 1
  }
  return out
}

function base(context: UmamiContext, path: string): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    website: context.websiteId,
    hostname: context.hostname,
    url: normalizePath(path),
  }
  if (context.language) payload.language = context.language.slice(0, 40)
  if (context.screen) payload.screen = context.screen.slice(0, 40)
  if (context.referrer) payload.referrer = context.referrer.slice(0, 300)
  if (context.distinctId) payload.id = context.distinctId.slice(0, 50)
  return payload
}

/** A count as a band: the exact number is a fact about one person's day, the band is the metric. */
export function bucketCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  if (value <= 5) return '1-5'
  if (value <= 20) return '6-20'
  if (value <= 100) return '21-100'
  return '100+'
}

/** A duration in seconds as a band, for the same reason. */
export function bucketSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0'
  if (seconds < 60) return '<1m'
  if (seconds < 300) return '1-5m'
  if (seconds < 900) return '5-15m'
  if (seconds < 3600) return '15-60m'
  return '60m+'
}

/** A score as a band, so a single sitting is not a row about one person's result. */
export function bucketPercent(percent: number): string {
  if (!Number.isFinite(percent) || percent <= 0) return '0'
  if (percent < 50) return '<50'
  if (percent < 70) return '50-69'
  if (percent < 90) return '70-89'
  return '90-100'
}

/** A pageview: an event with no name. */
export function buildPageview(context: UmamiContext, path: string, title?: string): UmamiPayload {
  const payload = base(context, path)
  if (title) payload.title = title.slice(0, 200)
  return { type: 'event', payload }
}

/** A custom event with typed data. An unknown name is refused rather than sent. */
export function buildEvent(
  context: UmamiContext,
  name: UmamiEventName,
  path: string,
  data: Record<string, UmamiValue | null | undefined> = {},
): UmamiPayload | null {
  if (!(UMAMI_EVENTS as readonly string[]).includes(name)) return null
  if (name.length > UMAMI_LIMITS.name) return null
  const payload = base(context, path)
  payload.name = name
  const values = eventData(data)
  if (Object.keys(values).length > 0) payload.data = values
  return { type: 'event', payload }
}

export interface WebVitals {
  /** Largest contentful paint, ms. */
  lcp?: number
  /** Cumulative layout shift, unitless. */
  cls?: number
  /** First contentful paint, ms. */
  fcp?: number
  /** Time to first byte, ms. */
  ttfb?: number
}

/** Web vitals for one page load. INP is deliberately absent: see the plan, section 4. */
export function buildPerformance(
  context: UmamiContext,
  path: string,
  vitals: WebVitals,
): UmamiPayload | null {
  const payload = base(context, path)
  let any = false
  for (const key of ['lcp', 'cls', 'fcp', 'ttfb'] as const) {
    const value = vitals[key]
    if (value === undefined || !Number.isFinite(value) || value < 0) continue
    payload[key] = Math.round(value * 100) / 100
    any = true
  }
  if (!any) return null
  return { type: 'performance', payload }
}

/** The collection endpoint for a configured origin. */
export function umamiEndpoint(host: string): string {
  return `${host.replace(/\/+$/, '')}/api/send`
}

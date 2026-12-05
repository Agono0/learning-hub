/**
 * @file index.ts
 * @description Route envelope and error mapping rules (spec 25, PLAT-984).
 *
 * Pure, no I/O. Every wrapped route answers with the shared `{ error, detail? }` envelope whatever
 * it throws (rule 1). One route is deliberately unwrapped, the image stream, because an envelope
 * would corrupt the binary body (rule 3). Bodies parse zod-first (rule 4), timezone offsets follow
 * `Date#getTimezoneOffset()` semantics (rule 5), and known domain errors map to their statuses
 * while unknown ones never leak internals (rule 6).
 */

/** The one envelope every wrapped route answers with (rule 1). */
export interface ApiEnvelope {
  error: string
  detail?: unknown
}

export function envelope(error: string, detail?: unknown): ApiEnvelope {
  return detail === undefined ? { error } : { error, detail }
}

/** The only unwrapped route and the reason it stays that way (rule 3). */
export const UNWRAPPED_ROUTES = ['/api/images/[id]'] as const
export const UNWRAPPED_ROUTE_REASON =
  'TD-08: the route streams raw bytes with the row content type; an envelope would corrupt them'

export function isUnwrappedRoute(path: string): boolean {
  return (UNWRAPPED_ROUTES as readonly string[]).includes(path)
}

/** Known domain errors keep their status; anything unknown is a generic 500 (rule 6). */
export const KNOWN_ERROR_STATUSES = {
  CardNotFoundError: 404,
  ValidationError: 400,
  AIUnavailableError: 400,
} as const

export function statusForError(errorName: string): number {
  return (KNOWN_ERROR_STATUSES as Record<string, number>)[errorName] ?? 500
}

/** A body failing its schema is a validation error, not a handler crash (rule 4). */
export function validationStatus(): 400 {
  return 400
}

/**
 * `Date#getTimezoneOffset()` semantics: minutes to add to local time to reach UTC, so a UTC+2
 * client sends -120 (rule 5, acceptance 3).
 */
export function offsetMinutesForZone(hoursEastOfUtc: number): number {
  // Normalise -0 to 0 so a UTC caller never sends a negative zero.
  return hoursEastOfUtc === 0 ? 0 : -hoursEastOfUtc * 60
}

/** The module is server-only; importing it drags the native client into a client bundle (rule 2). */
export function isServerOnly(): true {
  return true
}

/** An unknown error's envelope carries no internals (rule 6). */
export function unknownErrorDetail(): undefined {
  return undefined
}

/**
 * The client offset is `Date#getTimezoneOffset()`: minutes to add to local time to get UTC, so it is
 * negative east of UTC. -840 is UTC+14, -780 is UTC+13, +720 is UTC-12. The bounds are a superset
 * (840 is no real zone) so a value that was accepted before is still accepted.
 */
export const TZ_OFFSET_MIN = -840
export const TZ_OFFSET_MAX = 840

/** A missing or invalid offset behaves as UTC. */
export const TZ_OFFSET_DEFAULT = 0

/** The shared JSON body cap the envelope documents. */
export const DEFAULT_JSON_BODY_BYTES = 1024 * 1024

/** The offset for a raw query value: an in-range integer, else 0 (rule 2). */
export function tzOffset(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || raw.trim() === '') return TZ_OFFSET_DEFAULT
  const n = Number(raw)
  if (!Number.isInteger(n)) return TZ_OFFSET_DEFAULT
  if (n < TZ_OFFSET_MIN || n > TZ_OFFSET_MAX) return TZ_OFFSET_DEFAULT
  return n
}

/**
 * Minutes EAST of UTC for a client offset (`Date#getTimezoneOffset()`, negative east). A consumer
 * that wants an east-positive number converts here once instead of flipping a sign at the call.
 * UTC stays 0, never -0.
 */
export function minutesEastOfUtc(clientOffset: number): number {
  return clientOffset === 0 ? 0 : -clientOffset
}

export interface ErrorEnvelope {
  ok: false
  error: string
  code?: string
}

/** The envelope every error class produces (rule 4). */
/** One shape for every error class; `code` is additive and never replaces the message. */
export function errorEnvelope(message: string, code?: string): ErrorEnvelope {
  return code ? { ok: false, error: message, code } : { ok: false, error: message }
}

/** A schema failure at the boundary: 400, the shared message, and the offending field paths. */
export function invalidBodyEnvelope(fields: readonly string[]): {
  status: 400
  body: ErrorEnvelope & { detail: { path: string }[] }
} {
  return {
    status: 400,
    body: { ok: false, error: 'Invalid request body', detail: fields.map((path) => ({ path })) },
  }
}

/** The not-configured case keeps its 400 + needsSetup contract. */
export function aiNotConfiguredEnvelope(): {
  status: 400
  body: ErrorEnvelope & { needsSetup: true }
} {
  return {
    status: 400,
    body: {
      ok: false,
      error: 'AI is not configured — pick a provider and model in Settings.',
      needsSetup: true,
    },
  }
}

/**
 * A provider failure: 502 with a generic message and the error's name only. The provider message
 * is what carries base URLs, model ids and upstream statuses, so it is never used here (rule 3).
 */
export function aiErrorEnvelope(errorName: string): {
  status: 502
  body: ErrorEnvelope & { detail: string }
} {
  return { status: 502, body: { ok: false, error: 'AI request failed', detail: errorName } }
}

/** Text that would leak provider internals if it reached a client. */
export function leaksProviderText(text: string): boolean {
  return (
    /sk-[A-Za-z0-9_-]{8,}/.test(text) ||
    /Bearer\s+\S+/.test(text) ||
    /https?:\/\//i.test(text) ||
    /api[_-]?key/i.test(text)
  )
}

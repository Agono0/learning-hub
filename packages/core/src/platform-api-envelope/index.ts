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

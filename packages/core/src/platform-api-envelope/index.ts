/**
 * @file index.ts
 * @description Shared API envelope rules (spec 25, PLAT-1035).
 *
 * Pure, no I/O. One envelope shape for every error class (rule 4); the timezone offset threads
 * through with getTimezoneOffset semantics and 0 as the default, so a malformed query can never
 * crash a GET (rules 2 and 5); and an AI provider failure is sanitized, so keys, base URLs, model
 * ids and raw provider text never reach the client (rule 3).
 */

/** Offsets are minutes, getTimezoneOffset-style: UTC-12 to UTC+14. */
export const TZ_OFFSET_MIN = -720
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

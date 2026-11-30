/**
 * Error kinds and the response envelope (spec 22/01 REL-105). Extends the
 * existing taxonomy in `./index` without replacing it: every API error is a
 * stable `code`, a `kind` and a message key. The client picks the default
 * action from the kind, never renders a server sentence, and an unknown code
 * falls back to `internal`.
 */

export const ERROR_KINDS = [
  'input',
  'permission',
  'conflict',
  'unavailable',
  'rate_limited',
  'offline',
  'internal',
] as const

export type ErrorKind = (typeof ERROR_KINDS)[number]

export type ErrorAction =
  | 'show_field'
  | 'name_role'
  | 'offer_refresh'
  | 'retry_later'
  | 'show_wait'
  | 'offer_local_work'
  | 'offer_diagnostics'

export const DEFAULT_ACTION: Record<ErrorKind, ErrorAction> = {
  input: 'show_field',
  permission: 'name_role',
  conflict: 'offer_refresh',
  unavailable: 'retry_later',
  rate_limited: 'show_wait',
  offline: 'offer_local_work',
  internal: 'offer_diagnostics',
}

/** Stable code to kind map. Codes are never renamed for wording: logs and scripts match on them. */
export const ERROR_CODE_KINDS = {
  validation_failed: 'input',
  field_required: 'input',
  field_too_long: 'input',
  not_a_member: 'permission',
  role_too_low: 'permission',
  unauthorized: 'permission',
  version_conflict: 'conflict',
  edited_elsewhere: 'conflict',
  service_unavailable: 'unavailable',
  timeout: 'unavailable',
  rate_limited: 'rate_limited',
  offline: 'offline',
  internal_error: 'internal',
} as const satisfies Record<string, ErrorKind>

export type KnownErrorCode = keyof typeof ERROR_CODE_KINDS

export interface ErrorEnvelope {
  code: string
  kind: ErrorKind
  messageKey: string
  /** Seconds to wait, present for rate_limited. */
  retryAfterSec?: number
  /** For a conflict: which copy was kept, so last write wins is never silent. */
  keptCopy?: 'yours' | 'theirs'
}

export interface ResolvedError {
  envelope: ErrorEnvelope
  action: ErrorAction
  /** Set when the code was not in the map: log it locally so a gap shows in the log, not to the user. */
  unknownCode: string | null
}

/** Codes that appear under more than one kind (always empty for the shipped map). */
export function duplicateCodes(
  pairs: ReadonlyArray<readonly [string, ErrorKind]> = Object.entries(ERROR_CODE_KINDS) as Array<
    [string, ErrorKind]
  >,
): string[] {
  const seen = new Map<string, ErrorKind>()
  const dup = new Set<string>()
  for (const [code, kind] of pairs) {
    const prev = seen.get(code)
    if (prev !== undefined && prev !== kind) dup.add(code)
    seen.set(code, kind)
  }
  return [...dup]
}

/** Parse a Retry-After header value: whole seconds or an HTTP date. Null when unusable. */
export function parseRetryAfter(value: string | null | undefined, nowMs: number): number | null {
  if (value == null) return null
  const v = value.trim()
  if (/^\d+$/.test(v)) return Math.min(3600, Number(v))
  if (!/[A-Za-z]/.test(v)) return null // a bare number is seconds or junk, never a date
  const at = Date.parse(v)
  if (Number.isNaN(at)) return null
  return Math.min(3600, Math.max(0, Math.ceil((at - nowMs) / 1000)))
}

/** Resolve whatever the server sent into an envelope and the default action for its kind. */
export function resolveErrorEnvelope(raw: unknown): ResolvedError {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const code = typeof obj.code === 'string' ? obj.code : ''
  const mapped = (ERROR_CODE_KINDS as Record<string, ErrorKind>)[code]
  if (mapped === undefined) {
    return {
      envelope: { code: code || 'unknown', kind: 'internal', messageKey: 'errors.internal' },
      action: DEFAULT_ACTION.internal,
      unknownCode: code || 'unknown',
    }
  }
  const envelope: ErrorEnvelope = {
    code,
    kind: mapped,
    // The client builds the key from the code; a server sentence is never used.
    messageKey: `errors.${code}`,
  }
  if (mapped === 'rate_limited') {
    const sec =
      typeof obj.retryAfterSec === 'number' && Number.isFinite(obj.retryAfterSec)
        ? obj.retryAfterSec
        : 30
    envelope.retryAfterSec = Math.min(3600, Math.max(1, Math.ceil(sec)))
  }
  if (mapped === 'conflict') {
    envelope.keptCopy = obj.keptCopy === 'theirs' ? 'theirs' : 'yours'
  }
  return { envelope, action: DEFAULT_ACTION[mapped], unknownCode: null }
}

/**
 * @file index.ts
 * @description Route envelope and error mapping rules (spec 25, PLAT-984).
 *
 * Pure, no I/O. Every wrapped route answers with the shared `{ error, detail? }` envelope whatever
 * it throws (rule 1). One route is deliberately unwrapped, the image stream, because an envelope
 * would corrupt the binary body (rule 3). Bodies parse zod-first (rule 4), timezone offsets follow
 * `Date#getTimezoneOffset()` semantics (rule 5), and known domain errors map to their statuses
 * while unknown ones never leak internals (rule 6).
 *
 * The four offset windows are plain validators here, with a `safeParse`/`parse` handle over each so
 * a caller that wants a schema-shaped object still gets one. They were zod types until #6934: a
 * schema library in this module put it in the closure of every route that reads an offset, and the
 * window is nine lines of arithmetic. A caller that embeds an offset in its own `z.object` body
 * validates the raw field with the validator instead, which is the point - the boundary belongs to
 * the caller that knows what a missing offset means for it.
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
 * The accepted `tzOffset` window, in the sign the clients send: minutes to ADD to local time to get
 * UTC, so it is negative east of UTC (`-120` for UTC+2). The widest real zone is UTC+14, which is
 * `-840`, and the narrowest is UTC-12, which is `720`. Written the other way round - -720..840 -
 * the window admits a UTC-14 that does not exist and silently rejects Kiribati at UTC+14 and
 * anywhere at UTC+13, both of which then fall back to 0, i.e. UTC (#3142).
 */
export const TZ_OFFSET_MIN = -840
export const TZ_OFFSET_MAX = 720

/** A missing or invalid offset behaves as UTC. */
export const TZ_OFFSET_DEFAULT = 0

/**
 * The text a query string carries, which is the only form an offset can arrive in there: an optional
 * minus sign and digits, or nothing at all. `Number()` reads three values a caller never wrote -
 * `Number('0x10')` is 16, `Number('')` is 0 and `Number(' 12 ')` is 12 - and the first and the last
 * of those became real offsets. This refuses those two (#6934).
 */
const DECIMAL_INTEGER_TEXT = /^-?\d+$/

export interface OffsetIssue {
  path: readonly (string | number)[]
  message: string
}

/** What a validator answers: the value, or the reasons it is not one. */
export type OffsetValidated<T> = { data: T } | { issues: OffsetIssue[] }

/**
 * The schema-shaped handle the call sites already use, over a plain validator - the same shape
 * `focus-lock/session.ts` uses. The behaviour lives in a function a test can call without a schema
 * library; the handle keeps every existing `safeParse` call working unchanged.
 */
export interface OffsetSchema<T> {
  safeParse(raw: unknown): { success: true; data: T } | { success: false; error: { issues: OffsetIssue[] } }
  parse(raw: unknown): T
}

function asOffsetSchema<T>(validate: (raw: unknown) => OffsetValidated<T>): OffsetSchema<T> {
  return {
    safeParse(raw) {
      const result = validate(raw)
      return 'data' in result
        ? { success: true, data: result.data }
        : { success: false, error: { issues: result.issues } }
    },
    parse(raw) {
      const result = validate(raw)
      if ('issues' in result) {
        const [first] = result.issues
        throw new Error(first ? first.message : 'Invalid offset')
      }
      return result.data
    },
  }
}

function offsetIssue(message: string): OffsetValidated<never> {
  return { issues: [{ path: [], message }] }
}

/** A whole number inside the window, in `Date#getTimezoneOffset()` sign. */
export function validateTzOffsetValue(raw: unknown): OffsetValidated<number> {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) return offsetIssue('Expected an integer')
  if (raw < TZ_OFFSET_MIN || raw > TZ_OFFSET_MAX) {
    return offsetIssue(`Expected a number between ${TZ_OFFSET_MIN} and ${TZ_OFFSET_MAX}`)
  }
  return { data: raw }
}

/**
 * The same window for an offset that arrives as text (a query string), read as decimal digits. An
 * empty value is the same absence as a missing one - both mean no offset was given - so it answers
 * with the value a missing one gets rather than being refused. That rule is true of an offset and
 * false of a measured quantity beside it, which is why it is stated here, on the field, and not in
 * the query reader every parameter on a server goes through (#6934).
 */
export function validateTzOffsetQueryText(raw: unknown): OffsetValidated<number> {
  if (typeof raw !== 'string') return offsetIssue('Expected a string')
  if (raw === '') return { data: TZ_OFFSET_DEFAULT }
  if (!DECIMAL_INTEGER_TEXT.test(raw)) return offsetIssue('Expected a decimal integer')
  return validateTzOffsetValue(Number(raw))
}

/**
 * The east-positive convention, which also exists in this tree (UTC+2 is `120`, not `-120`) and is
 * a different question from the one above: here UTC-12 is `-720` and UTC+14 is `840`. Stated once so
 * a surface that means east-positive says so by using this name, and one that means
 * getTimezoneOffset says so by using the other.
 */
export const UTC_OFFSET_MIN = -720
export const UTC_OFFSET_MAX = 840

/** A whole number inside the east-positive window. */
export function validateUtcOffsetValue(raw: unknown): OffsetValidated<number> {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) return offsetIssue('Expected an integer')
  if (raw < UTC_OFFSET_MIN || raw > UTC_OFFSET_MAX) {
    return offsetIssue(`Expected a number between ${UTC_OFFSET_MIN} and ${UTC_OFFSET_MAX}`)
  }
  return { data: raw }
}

/**
 * The east-positive window for an offset that arrives as text, read as decimal digits, with an empty
 * value answered the way a missing one is: both conventions call no offset zero.
 */
export function validateUtcOffsetQueryText(raw: unknown): OffsetValidated<number> {
  if (typeof raw !== 'string') return offsetIssue('Expected a string')
  if (raw === '') return { data: TZ_OFFSET_DEFAULT }
  if (!DECIMAL_INTEGER_TEXT.test(raw)) return offsetIssue('Expected a decimal integer')
  return validateUtcOffsetValue(Number(raw))
}

/** The schema-shaped handles, for callers that use `safeParse`/`parse` directly. */
export const tzOffsetValueSchema = asOffsetSchema(validateTzOffsetValue)
export const tzOffsetQueryValueSchema = asOffsetSchema(validateTzOffsetQueryText)
export const utcOffsetValueSchema = asOffsetSchema(validateUtcOffsetValue)
export const utcOffsetQueryValueSchema = asOffsetSchema(validateUtcOffsetQueryText)

/** The shared JSON body cap the envelope documents. */
export const DEFAULT_JSON_BODY_BYTES = 1024 * 1024

/**
 * The offset for a raw query value: an in-range integer, else 0 (rule 2). The text is read the way
 * the query schemas above read it - decimal digits only - so the module has one rule for the text
 * form rather than two that disagree about `0x10` (#6934).
 */
export function tzOffset(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || !DECIMAL_INTEGER_TEXT.test(raw)) return TZ_OFFSET_DEFAULT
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

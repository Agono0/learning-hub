/**
 * The server's HTTP envelope rules: body limits, error mapping and the shape a
 * failure takes on the wire (spec PLAT-1774, the `http` surface of the server
 * area).
 *
 * The implementation of record is `apps/server/src/http.ts`. It reads a stream
 * and writes to a `ServerResponse`, so its decisions cannot be exercised without
 * a socket. What is here is the deciding part: how large a body may be, what
 * status each thrown error becomes, and what a client is told about it.
 */

/** Maximum accepted JSON body size: 1 MiB, which is generous for review batches. */
export const MAX_BODY_BYTES = 1024 * 1024

/** Status for a body over the limit. */
export const PAYLOAD_TOO_LARGE_STATUS = 413

/** The message a body over the limit carries, in both the declared and the streamed refusal. */
export const PAYLOAD_TOO_LARGE_MESSAGE = 'Request body too large'

export interface ErrorEnvelope {
  error: string
  detail?: unknown
  /** The machine code of the refusal, when it has one: see {@link INVALID_BODY_CODE}. */
  code?: string
}

/**
 * The error body: `{ error }`, plus `detail` and `code` only when each is given.
 *
 * `code` belongs here, not in one host's writer, because both hosts answer the
 * same refusal: the web app's `readJson` has sent `invalid_json` / `invalid_body`
 * since AMB-4, and the server dropped the code it had in hand, so one over-long
 * if-then plan answered `{error, code, detail}` on the web host and `{error,
 * detail}` on the server for the same input.
 */
export function errorEnvelope(message: string, detail?: unknown, code?: string): ErrorEnvelope {
  return {
    error: message,
    ...(detail === undefined ? {} : { detail }),
    ...(code === undefined ? {} : { code }),
  }
}

export interface MappedError {
  status: number
  message: string
  detail?: unknown
  /** The machine code an `ApiError` carries, so the wire body can keep it. */
  code?: string
  /** True when the real error must be logged rather than shown. */
  sanitized: boolean
}

/**
 * Map a thrown value to a status and a message.
 *
 * The order matters: an API error carries its own status, a missing card is a
 * 404, a validation failure is a 400, and everything else is a 500 that says
 * "Internal error" and nothing more, because an unhandled error's message is
 * exactly where a stack, a path or a query string leaks.
 *
 * The error classes are matched by name rather than by import, so this module
 * stays free of the database package. The blind spot that creates is stated:
 * an error that happens to be named `CardNotFoundError` is treated as one.
 *
 * The API-error branch requires the name too. A bare `status` property is not
 * enough: plenty of transport errors carry one, and treating them as API errors
 * would put their message on the wire instead of the sanitized 500. The server
 * checks `instanceof ApiError`, whose constructor sets this name.
 */
export function mapError(err: unknown): MappedError {
  if (typeof err === 'object' && err !== null) {
    const candidate = err as {
      name?: unknown
      message?: unknown
      status?: unknown
      detail?: unknown
      code?: unknown
    }
    if (
      candidate.name === 'ApiError' &&
      typeof candidate.status === 'number' &&
      typeof candidate.message === 'string'
    ) {
      return {
        status: candidate.status,
        message: candidate.message,
        detail: candidate.detail,
        ...(typeof candidate.code === 'string' ? { code: candidate.code } : {}),
        sanitized: false,
      }
    }
    if (candidate.name === 'CardNotFoundError' && typeof candidate.message === 'string') {
      return { status: 404, message: candidate.message, sanitized: false }
    }
    if (candidate.name === 'ValidationError' && typeof candidate.message === 'string') {
      return { status: 400, message: candidate.message, sanitized: false }
    }
  }
  return { status: 500, message: 'Internal error', sanitized: true }
}

/**
 * Decide whether a body may be read.
 *
 * A declared length over the limit is refused before a byte is read, and the
 * streamed count is still enforced, because the header can be absent (chunked)
 * or wrong. Both answers are the same 413 and the same message.
 */
export function checkBodySize(
  declaredLength: string | null | undefined,
  limit = MAX_BODY_BYTES,
): {
  ok: boolean
  status?: number
  message?: string
} {
  const declared = Number(declaredLength)
  if (Number.isFinite(declared) && declared > limit) {
    return { ok: false, status: PAYLOAD_TOO_LARGE_STATUS, message: PAYLOAD_TOO_LARGE_MESSAGE }
  }
  return { ok: true }
}

/** True when a streamed byte count has crossed the limit. */
export function exceededBodyLimit(size: number, limit = MAX_BODY_BYTES): boolean {
  return size > limit
}

/** The two messages a malformed or invalid body produces, as recorded. */
export const INVALID_JSON_MESSAGE = 'Request body must be valid JSON'
export const INVALID_BODY_MESSAGE = 'Invalid request body'
export const INVALID_QUERY_MESSAGE = 'Invalid query parameters'

/**
 * The machine codes those three refusals carry, so a client can act on the kind of refusal instead
 * of reading the sentence (AMB-4: the web API's own zod parsing answered with a message and no
 * code, while the reading handlers and the worker already used these tokens).
 */
export const INVALID_JSON_CODE = 'invalid_json'
export const INVALID_BODY_CODE = 'invalid_body'
export const INVALID_QUERY_CODE = 'invalid_query'

/**
 * The only part of a schema `readJson` and `readQuery` use. A zod schema
 * satisfies it structurally, and so does a hand-written validator that returns
 * the same `{ success, data } | { success: false, error: { issues } }` shape -
 * so a body or query schema can stop being zod without the caller changing.
 */
export interface JsonBodySchema<T> {
  safeParse(raw: unknown):
    | { success: true; data: T }
    | {
        success: false
        error: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }
      }
}

/** Flatten a list of `{ path, message }` issues into the envelope's detail array. */
export function issueDetail(
  // zod's own issue paths are PropertyKey[], so a narrower parameter would make every caller cast.
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): { path: string; message: string }[] {
  return issues.map((issue) => ({ path: issue.path.map(String).join('.'), message: issue.message }))
}

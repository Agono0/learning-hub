/**
 * The API error body (PAPI-005; spec 14.7): `{ code, message, field?, scope?, requestId }`.
 * Stable codes, short safe messages, no stack, no internal path, and a not-found that is
 * identical for a missing object and one the caller may not read.
 */

export interface ApiErrorBody {
  code: string
  message: string
  field?: string | Record<string, string>
  scope?: string
  requestId: string
}

/** The published code list. A code is never reused for a different meaning (rule 2). */
export const API_ERROR_CODES: Readonly<Record<string, number>> = {
  unauthenticated: 401,
  forbidden: 403,
  scope_missing: 403,
  not_found: 404,
  validation: 422,
  conflict: 409,
  rate_limited: 429,
  payload_too_large: 413,
  server_error: 500,
  unsupported_version: 400,
  // A hosted plan limit refused the write (ENT-003; the same code LIMIT_REFUSAL_CODE carries, so a
  // client keys off one code and not a second spelling of it).
  'plan.limit.exceeded': 403,
}

export function statusFor(code: string): number {
  return API_ERROR_CODES[code] ?? 500
}

/** A request id that is safe to quote in support: time-ordered, short, no user data. */
export function newRequestId(now: number, random: () => number = Math.random): string {
  return `req_${now.toString(36)}${Math.floor(random() * 36 ** 4)
    .toString(36)
    .padStart(4, '0')}`
}

export function apiError(
  code: string,
  message: string,
  requestId: string,
  extra: { field?: string | Record<string, string>; scope?: string } = {},
): { status: number; body: ApiErrorBody; headers: Record<string, string> } {
  const known = code in API_ERROR_CODES
  const finalCode = known ? code : 'server_error'
  return {
    status: statusFor(finalCode),
    // A server error never carries the caller's message: only a code and the request id.
    body: {
      code: finalCode,
      message: finalCode === 'server_error' ? 'Something went wrong' : message,
      requestId,
      ...(finalCode === 'server_error' ? {} : extra),
    },
    headers: { 'x-request-id': requestId },
  }
}

/** Missing and unreadable objects look the same (rule 6). */
export function notFound(requestId: string) {
  return apiError('not_found', 'Not found', requestId)
}

/** Any key refusal is one 401 with no hint about which key or which part failed (rule 5). */
export function unauthenticated(requestId: string) {
  return apiError('unauthenticated', 'Authentication is required', requestId)
}

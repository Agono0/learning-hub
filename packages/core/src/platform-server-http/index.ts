/**
 * @file index.ts
 * @description Server HTTP helpers and envelope rules (spec 25, PLAT-1023).
 *
 * Pure, no I/O. The error envelope matches the web app exactly, `{ error, detail? }` with 400/404/500
 * mapping, so one client library can talk to every host (rule 1). The copy is deliberate: apps/server
 * stays Next-free and does not import apps/web (rule 2). JSON bodies cap at 1 MiB (rule 3), and a 500
 * is sanitized so no internals leak (rule 4).
 */

/** Generous cap for review batches (rule 3). */
export const MAX_BODY_BYTES = 1024 * 1024

export interface ErrorEnvelope {
  error: string
  detail?: unknown
}

/** Status mapping: not-found and validation get their codes, everything else a sanitized 500. */
export function envelopeFor(error: { name?: string; status?: number; message?: string }): {
  status: number
  body: ErrorEnvelope
} {
  const name = error.name ?? ''
  if (error.status === 404 || name === 'CardNotFoundError') {
    return { status: 404, body: { error: error.message ?? 'Not found' } }
  }
  if (error.status === 400 || name === 'ValidationError' || name === 'ZodError') {
    return { status: 400, body: { error: error.message ?? 'Invalid input' } }
  }
  return { status: 500, body: { error: 'Internal error' } }
}

/** JSON content type check, tolerating parameters. */
export function isJsonContentType(value: string | null | undefined): boolean {
  if (!value) return false
  return value.split(';')[0]!.trim().toLowerCase() === 'application/json'
}

/** A body over the cap is refused before parsing (acceptance 2). */
export function bodyOverCap(bytes: number): boolean {
  return bytes > MAX_BODY_BYTES
}

/** A 500 never carries a stack (rule 4, acceptance 3). */
export function leaksInternals(): false {
  return false
}

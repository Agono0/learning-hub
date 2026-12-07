/**
 * Shared helpers for the forms handlers: id params from the registry path,
 * the 404 response every unknown id gets, and FormError → 400 mapping so a
 * core rule refusal reaches the client as a field-level error, never a 500.
 */
import { safeMessage } from '../errors'
import { ApiError } from '@/lib/api'
import { getForm } from '@learning-hub/db/repos/forms'
import type { Principal } from '@learning-hub/core/auth/index'
import { requireWorkspaceMember } from '@/lib/auth'
import { clientAddress } from '../../public-limits'
import { createRateTracker, FormError, hashClient } from '@learning-hub/core/forms'

/** decodeURIComponent that answers the raw text for a malformed escape, so a bad id is a 404, not a 500. */
function safeDecode(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function formParams(req: Request): { id: string } {
  const url = new URL(req.url)
  const segments = url.pathname.split('/').filter(Boolean)
  // /api/forms/:id/... — the id is always the segment after "forms".
  const id = segments[segments.indexOf('forms') + 1]
  return { id: decodeURIComponent(id ?? '') }
}

/** Path helper for the public /api/f/:publicId routes. */
export function publicIdParam(req: Request): string {
  const url = new URL(req.url)
  const segments = url.pathname.split('/').filter(Boolean)
  return safeDecode(segments[segments.indexOf('f') + 1] ?? '')
}

/** Path helper for /api/forms/submission/:token. A draft token is never read
 * from a path: the resume route takes it in the body (see forms/draft/route.ts). */
export function tokenParam(req: Request): string {
  const url = new URL(req.url)
  const segments = url.pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.length - 1] ?? '')
}

/** Resolve a private form id only within the caller's workspace. */
export function getOwnedForm(principal: Principal, id: string) {
  const form = getForm(id)
  if (!form) return null
  try {
    requireWorkspaceMember(principal, form.workspaceId)
    return form
  } catch (error) {
    if (error instanceof ApiError && error.code === 'wrong_workspace') return null
    throw error
  }
}

export function notFound(): Response {
  // Unpublished and deleted forms return the same not-found (FRS-001 rule
  // 9), so a probe cannot confirm that a form or a workspace exists.
  return Response.json({ error: 'Not found' }, { status: 404 })
}

export function guardFormError(run: () => Response): Response {
  try {
    return run()
  } catch (error) {
    if (error instanceof FormError)
      return Response.json({ error: safeMessage(error), code: error.code }, { status: 400 })
    throw error
  }
}

/** The path segment right after a literal one, e.g. the id after "versions". */
export function segmentAfter(req: Request, literal: string): string {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return safeDecode(segments[segments.lastIndexOf(literal) + 1] ?? '')
}

// ─── Abuse control state (FRS-005), per server process ──────────────────────

/** One tracker and one signing secret per process. Counters are timestamps
 * only; the secret signs challenges and salts address hashes. A restart
 * resets both, which is acceptable: limits are a speed bump, not a ledger. */
export const rateTracker = createRateTracker()
export const rateSecret = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)), (b) =>
  b.toString(16).padStart(2, '0'),
).join('')

/**
 * A salted hash of the caller's address, or null when the install cannot tell callers apart - and
 * then only the global cap applies, so nobody is blocked on a guess. The salt rotates daily; no raw
 * address is kept anywhere.
 *
 * The address is read from `X-Forwarded-For` only when the install says a proxy stands in front of
 * it, through `LH_TRUSTED_PROXIES` (`clientAddress` in ../../public-limits). This used to fall back
 * to the rightmost header entry unconditionally, so on an install with no proxy configured the
 * header was the whole answer: a caller could send a different address on every request and get a
 * fresh per-address bucket each time, which is the same as having no per-address limit. The header
 * is a claim by the caller; only a configured proxy makes it evidence.
 */
export function clientHashOf(req: Request): string | null {
  const address = clientAddress(req)
  if (!address) return null
  return hashClient(`${rateSecret}|${new Date().toISOString().slice(0, 10)}`, address)
}

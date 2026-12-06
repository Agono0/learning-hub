/**
 * Shared helpers for the forms handlers: id params from the registry path,
 * the 404 response every unknown id gets, and FormError → 400 mapping so a
 * core rule refusal reaches the client as a field-level error, never a 500.
 */
import { safeMessage } from '../errors'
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

/** A salted hash of the caller's address, or null when none is usable (then
 * only the per-link limit applies, so nobody is blocked on a guess). The
 * salt rotates daily; no raw address is kept anywhere. */
/**
 * How many proxies in front of this server append to X-Forwarded-For. ASSUMES exactly one (the
 * platform edge, which appends the address it saw), so the visitor is the RIGHTMOST entry: a
 * client can prepend entries of its own, never replace the one the edge adds. If a second proxy is
 * ever put in front, this changes to 2 (the entry the first proxy appended is then second from the
 * right). When LH_TRUSTED_PROXIES is set, that install's own list decides instead.
 */
export const TRUSTED_PROXY_HOPS = 1

export function clientHashOf(req: Request): string | null {
  const configured = clientAddress(req)
  const chain = (req.headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
  const fromChain = chain[Math.max(0, chain.length - TRUSTED_PROXY_HOPS)]
  const address = configured ?? fromChain ?? req.headers.get('x-real-ip')?.trim()
  if (!address) return null
  return hashClient(`${rateSecret}|${new Date().toISOString().slice(0, 10)}`, address)
}

/**
 * Server-side identity for route handlers (lane L5): `resolvePrincipal` / `requirePrincipal`.
 *
 * A handler never reads who is asking from its payload. It calls `requirePrincipal(req)` and gets
 * `{ actorId, workspaceId, capabilities }` built from, in order: the hub worker's in-process mark,
 * the session cookie, an `Authorization: Bearer` key. A key is never the owner: its own scopes
 * intersected with its holder's seat are its authority. The pure decisions live in
 * `@learning-hub/core/auth`; this file collects the evidence from the Request and turns a refusal
 * into a tagged HTTP error.
 *
 * SERVER-only (imports @learning-hub/db), like ./api.
 */
import {
  claimMatches,
  hasCapability,
  resolvePrincipal as resolveCore,
  type Principal,
  type PrincipalEvidence,
  type PrincipalRefusal,
} from '@learning-hub/core/auth/index'
import type { CapabilityId } from '@learning-hub/core/workspace/capabilities'
import { principalLookup } from '@learning-hub/db/repos/owner-auth'
import { ownerHandle } from '@learning-hub/db/repos/plan-shares'
import { actorAddresses, memberActorId } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, jsonError } from './api'
import { isInProcess } from './in-process-mark'
import { markCapabilityChecked } from './key-scope-mark'
import { principalOf, rememberPrincipal } from './request-principal'

export const SESSION_COOKIE = 'lh_session'
/** Used instead of `SESSION_COOKIE` on https, so a sibling subdomain cannot plant it. */
export const SESSION_COOKIE_SECURE = '__Host-lh_session'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** Read one cookie value from a Cookie header. Never throws on a malformed header. */
export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    if (part.slice(0, eq).trim() === name) {
      const raw = part.slice(eq + 1).trim()
      try {
        return decodeURIComponent(raw)
      } catch {
        return null
      }
    }
  }
  return null
}

/** `Authorization: Bearer x` -> `x`, or null. */
export function readBearer(header: string | null): string | null {
  if (!header) return null
  const m = /^Bearer\s+(\S+)$/i.exec(header.trim())
  return m ? m[1]! : null
}

/**
 * A cookie-authenticated write must come from this origin. `Sec-Fetch-Site` is set by the browser
 * and cannot be set by page script; when it is absent (older browsers) the `Origin` host must
 * equal the `Host`. A write with neither is refused: a browser always sends one of them, so a
 * request without both is not a browser acting for the person. Reads are not checked here.
 */
export function isSameOriginWrite(input: {
  method: string
  host: string | null
  origin: string | null
  secFetchSite: string | null
}): boolean {
  if (SAFE_METHODS.has(input.method.toUpperCase())) return true
  const site = input.secFetchSite?.toLowerCase() ?? null
  if (site) return site === 'same-origin'
  if (!input.origin || !input.host) return false
  try {
    return new URL(input.origin).host.toLowerCase() === input.host.toLowerCase()
  } catch {
    return false
  }
}

/** Collect what the transport knows. The body and the query are never read. */
export function evidenceFrom(req: Request): PrincipalEvidence {
  const cookies = req.headers.get('cookie')
  return {
    inProcess: isInProcess(req),
    sessionToken: readCookie(cookies, SESSION_COOKIE_SECURE) ?? readCookie(cookies, SESSION_COOKIE),
    bearerToken: readBearer(req.headers.get('authorization')),
    route: new URL(req.url).pathname,
  }
}

/**
 * The type `requirePrincipal` returns and `requireSeat` takes. Re-exported because a handler that
 * holds a principal has to be able to name it: `import { type Principal } from '@/lib/auth'` is
 * TS2459 without this, and the caller still compiled and ran, because a `type` specifier is erased
 * by the transform and `apps/web` is typechecked in partitions rather than on a pull request. So the
 * error landed unnoticed and the type was unchecked everywhere it was read.
 */
export type { Principal }

export type ResolveOutcome =
  | { ok: true; principal: Principal }
  | { ok: false; refusal: PrincipalRefusal | 'csrf'; detail?: string }

/** Resolve without throwing. A cookie session on a cross-site write is refused as `csrf`. */
export function resolvePrincipal(req: Request, nowMs: number = Date.now()): ResolveOutcome {
  const evidence = evidenceFrom(req)
  const result = resolveCore(evidence, principalLookup(), nowMs)
  if (!result.ok) return result
  if (
    result.principal.via === 'session' &&
    !isSameOriginWrite({
      method: req.method,
      host: req.headers.get('host'),
      origin: req.headers.get('origin'),
      secFetchSite: req.headers.get('sec-fetch-site'),
    })
  ) {
    return { ok: false, refusal: 'csrf' }
  }
  return result
}

const STATUS: Record<PrincipalRefusal | 'csrf', { status: 401 | 403; code: string; text: string }> =
  {
    no_credentials: { status: 401, code: 'auth_required', text: 'Sign in to continue' },
    owner_uninitialized: {
      status: 401,
      code: 'owner_uninitialized',
      text: 'This install has no owner yet',
    },
    session_unknown: { status: 401, code: 'auth_required', text: 'Sign in to continue' },
    session_expired: { status: 401, code: 'session_expired', text: 'Your session ended' },
    session_revoked: { status: 401, code: 'session_revoked', text: 'Your session ended' },
    key_refused: { status: 401, code: 'key_refused', text: 'That key was refused' },
    actor_not_owner: { status: 403, code: 'not_owner', text: 'Not allowed' },
    csrf: { status: 403, code: 'cross_site_write', text: 'Cross-site request refused' },
  }

// A capability refusal carries its own code and reuses the sentence the owner refusal already
// answers with: the code is what a caller acts on, and this body is developer-facing.
const DENIED_TEXT = STATUS.actor_not_owner.text

/**
 * The one call a protected route makes. Throws a tagged 401/403 `withRoute` turns into JSON.
 * Pass `capability` to also require a named capability (owner sessions hold `*`, keys only what
 * their scopes allow).
 */
export function requirePrincipal(
  req: Request,
  opts: { capability?: CapabilityId; workspaceId?: string; allowMember?: boolean } = {},
): Principal {
  const r = resolvePrincipal(req)
  if (!r.ok) {
    const s = STATUS[r.refusal]
    throw new ApiError(s.status, s.text, undefined, s.code)
  }
  // One principal object per request: helpers resolve again from inside themselves
  // (`pageScope`, `requirePageAccess`, `requireKeyHolds`), and a mark one of them puts on the
  // principal has to be visible to the request's end. Resolution is the same evidence either way.
  const first = principalOf(req)
  const p =
    first !== null && first.actorId === r.principal.actorId && first.via === r.principal.via
      ? first
      : r.principal
  // A member session may use a route that checks a seat for itself. API keys are never the owner,
  // so a key that names no capability is refused when the request ends (`withRoute`), not here: at
  // this point no route has had the chance to say what it needs (#5718).
  if (p.via === 'session' && !p.isOwner && opts.allowMember !== true) {
    const s = STATUS.actor_not_owner
    throw new ApiError(s.status, s.text, undefined, s.code)
  }
  if (opts.capability) {
    if (!hasCapability(p, opts.capability)) {
      throw new ApiError(403, DENIED_TEXT, undefined, 'capability_missing')
    }
    // A key that named a capability is bounded by its scopes, whatever the route does next.
    markCapabilityChecked(p)
  }
  if (opts.workspaceId && p.workspaceId !== null && p.workspaceId !== opts.workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  // `readQuery` and `readJson` hold a key to its pin against the workspace the request names.
  rememberPrincipal(req, p)
  return p
}

/**
 * A key may do only what its scopes grant, on routes that decide by the caller's member seat.
 *
 * Several routes ask what the caller's SEAT may do (`loadMemberCapabilities` by actor). For a key the
 * actor is the key's owner, so the seat is the owner's, and the key's own scopes were never read: a
 * `page:read` key made by an admin could create and revoke access links and run audit retention.
 * Call this next to the seat check. A session is not touched, because its reach IS the seat. A key
 * must hold the capability itself (`hasCapability` over its scopes), so a key keeps working wherever
 * a scope really carries the capability, and is refused where none does.
 */
export function requireKeyHolds(principal: Principal, capability: string): void {
  if (principal.via !== 'api_key') return
  if (!hasCapability(principal, capability))
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  // This route reads the key's authority for itself, so the key is bounded here and not by the
  // end-of-request refusal in `withRoute`.
  markCapabilityChecked(principal)
}

/**
 * A row the caller must own, or the same 404 a missing row gets.
 *
 * `rowOwnerId` is the row's OWN actor column, read from the row, never the caller's claim about who
 * they are: a route that acts on a row addressed by id hands the column here and this compares it to
 * the principal. The refusal is 404 rather than 403 so "not yours" and "does not exist" are
 * indistinguishable, which is what an id-addressed resource owes a caller who is not its owner.
 */
export function requireOwnedRow(
  principal: Pick<Principal, 'actorId'>,
  rowOwnerId: string | null | undefined,
): void {
  if (!rowOwnerId || rowOwnerId !== principal.actorId) {
    throw new ApiError(404, 'not-found', undefined, 'not-found')
  }
}

/**
 * The principal plus proof of a seat in the workspace the request names.
 *
 * A session is not pinned to a workspace, so the seat is the check; a key is pinned, and
 * `requirePrincipal` already refuses a key pointed at another workspace before this runs.
 * Call it after `requirePrincipal` and after the workspace id is parsed, so an anonymous
 * request is refused for its identity (401) before its parameters are judged.
 */
/**
 * The caller's own address, or a refusal.
 *
 * A join through a verified domain writes a member row for an address, so the address has to be the
 * caller's own: otherwise the route seats whoever the request names, in a workspace that only asked
 * for a verified domain. The principal carries an actor id and no address, and there is no account
 * row to read one from, so the address comes from the caller's own member rows (`actorAddresses`).
 *
 * Two answers are refused rather than guessed, because a refusal is the safe side of a route that
 * hands out membership: no row at all (nothing proves an address for this caller) and more than one
 * distinct address (the rows disagree about who the caller is).
 */
export function requireOwnAddress(principal: Principal, claimed: string): string {
  const own = actorAddresses(principal.actorId)
  if (own.length === 0)
    throw new ApiError(
      403,
      'Join with the address your account is known by',
      undefined,
      'address_unknown',
    )
  if (own.length > 1)
    throw new ApiError(
      403,
      'Your account holds more than one address; join with the one you signed in with',
      undefined,
      'address_ambiguous',
    )
  if (own[0] !== claimed.trim().toLowerCase())
    throw new ApiError(403, 'That is not your address', undefined, 'not_your_address')
  return own[0] as string
}

export function requireWorkspaceMember(principal: Principal, workspaceId: string): Principal {
  // A key is pinned to one workspace and the pin is the whole of its reach. The seat lookup below
  // answers for the key's owner, who may hold a seat in many workspaces (and, for the install
  // owner, every page workspace), so without this a key could act outside the one it was made
  // for. A key principal always carries a pin; one with none is refused rather than let through.
  // A member session may carry a pin too, but this check is not where it is read: a session's
  // reach is its seat, which is the lookup below, and `requirePrincipal` is what holds its pin to
  // the workspace the request names.
  if (principal.via === 'api_key' && principal.workspaceId !== workspaceId)
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  if (!principalLookup().actorOwnsOrBelongs(principal.actorId, workspaceId))
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return principal
}

/**
 * The seat the request is about to act in, checked: the one call a route makes when it takes a
 * workspace id from the query, the body or the path.
 *
 * The id proves which workspace the caller is naming, not that the caller belongs to it. A key
 * carries a pin, and `requirePrincipal` only uses that pin when the route hands the id over; a
 * member session may carry one too, and the same rule holds it. The seat lookup is the one check
 * that answers for both, so a route that reads or writes in a workspace it named calls this first.
 *
 * The refusal is 403 `wrong_workspace`, not 404: a workspace id is not a secret, and a listing
 * route that answered "not found" for a workspace the caller can see in their own switcher would
 * be a lie. Id-addressed resources keep their own 404, where "not yours" and "does not exist"
 * should be indistinguishable.
 */
export function requireSeat(principal: Principal, workspaceId: string): Principal {
  return requireWorkspaceMember(principal, workspaceId)
}

/**
 * The handle the install owner's account answers to, or null when `principal` is not the owner.
 *
 * A public route sometimes has to know whether its reader is the owner: a plan share is addressed
 * by a handle, and this install has exactly one handle to name. `resolvePrincipal` is the resolver
 * public routes use, and it also admits a member session and any live key, so "resolved" is not
 * "the owner" - a route that answers with a handle has to ask for the owner itself (#3478).
 */
export function ownerHandleIfOwner(principal: Principal): string | null {
  return principal.isOwner ? ownerHandle() : null
}

/**
 * The same, for a route that acts as the owner's account: refuses a principal that is not the
 * owner. A route that grows `allowMember` later must not hand the owner's handle to a member, so
 * the check lives here rather than only in the route's `requirePrincipal` call.
 */
export function requireOwnerHandle(principal: Principal): string {
  const handle = ownerHandleIfOwner(principal)
  if (handle === null) throw new ApiError(403, 'Not allowed', undefined, 'not_owner')
  return handle
}

/**
 * For handlers that are not wrapped in `withRoute` (a bare `export async function GET`): the same
 * check as `requirePrincipal`, answered as a 401/403 Response instead of a throw, so the handler
 * keeps its shape. Returns null when a principal is present.
 */
export function principalRefusal(req: Request): Response | null {
  const r = resolvePrincipal(req)
  if (r.ok) return null
  const s = STATUS[r.refusal]
  return jsonError(s.status, s.text, undefined, s.code)
}

/**
 * The transition rule: routes that still receive an identity field keep accepting it as a CLAIM,
 * and it must equal the verified principal. Throws 403 otherwise. Remove the field from the
 * schema once the clients stop sending it.
 *
 * `required` is for the sites whose schema already demands the field: it says at the call site that
 * an absent claim is a refusal rather than "no claim". It changes nothing a client can reach today -
 * a body or query missing a required field is refused by the schema before this runs - and it is
 * there so the rule survives the field becoming optional, and so a reader can tell the two kinds of
 * site apart. The sites whose schema makes the field optional pass nothing and say why.
 */
export function assertClaim(
  principal: Principal,
  claimed: string | null | undefined,
  opts: { required?: boolean } = {},
): void {
  const absent = claimed === null || claimed === undefined || claimed === ''
  if ((opts.required === true && absent) || !claimMatches(principal, claimed)) {
    throw new ApiError(403, 'Not allowed', undefined, 'actor_mismatch')
  }
}

/**
 * For the workspace-admin routes, whose `actorId` names a workspace MEMBER row, not an account:
 * the session may act as that row only when the row carries the session's actor id. A row with no
 * actor id cannot be assumed by any session (403).
 *
 * A member id that resolves to no row is refused as well (403), and that is the check doing its
 * job rather than an edge of it: an id that matches no member names nobody, so there is nothing
 * for it to match, and letting it through let any caller satisfy the check by sending an id that
 * does not exist. The not-found each service answers is about its own target - an invite, a member
 * being removed, a workspace - never about the caller this claim names, so no caller loses a 404
 * here. What does change: a client holding a stale member id (its row was removed, or its
 * workspace deleted) now answers 403 `actor_mismatch` instead of acting as a row that is gone.
 */
export function assertMemberClaim(
  principal: Principal,
  workspaceId: string,
  memberId: string | null | undefined,
): void {
  // A key is pinned to one workspace, and the claim names another: refuse before the member row is
  // read, so a route that parses its body some other way than `readJson` cannot act across the pin.
  // `readJson` holds a key to its pin for the body it parses; this is the same rule where the claim
  // is asserted, and the two answer with the same refusal.
  if (principal.via === 'api_key' && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  if (memberId == null) return
  const linked = memberActorId(workspaceId, memberId)
  if (linked === undefined || linked === null || !claimMatches(principal, linked)) {
    throw new ApiError(403, 'Not allowed', undefined, 'actor_mismatch')
  }
}

/** `Set-Cookie` value for a new session token. HttpOnly, SameSite=Strict, Secure on https. */
export function sessionCookie(req: Request, token: string, expiresAt: string): string {
  const https = isHttps(req)
  const name = https ? SESSION_COOKIE_SECURE : SESSION_COOKIE
  const maxAge = Math.max(0, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000))
  return `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${https ? '; Secure' : ''}`
}

/** `Set-Cookie` that clears the session cookie. */
export function clearSessionCookie(req: Request): string {
  const https = isHttps(req)
  const name = https ? SESSION_COOKIE_SECURE : SESSION_COOKIE
  return `${name}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${https ? '; Secure' : ''}`
}

function isHttps(req: Request): boolean {
  if (new URL(req.url).protocol === 'https:') return true
  return req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase() === 'https'
}

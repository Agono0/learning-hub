/**
 * Server-side identity for route handlers (lane L5): `resolvePrincipal` / `requirePrincipal`.
 *
 * A handler never reads who is asking from its payload. It calls `requirePrincipal(req)` and gets
 * `{ actorId, workspaceId, capabilities }` built from, in order: the hub worker's in-process mark,
 * the session cookie, an `Authorization: Bearer` key. The pure decisions live in
 * `@learning-hub/core/auth`; this file collects the evidence from the Request and turns a refusal
 * into a tagged HTTP error.
 *
 * SERVER-only (imports @learning-hub/db), like ./api.
 */
import { logLine } from '@learning-hub/core/vault/logs'
import {
  claimMatches,
  hasCapability,
  resolvePrincipal as resolveCore,
  type Principal,
  type PrincipalEvidence,
  type PrincipalRefusal,
} from '@learning-hub/core/auth/index'
import { memberActorId, ownerHandle, principalLookup } from '@learning-hub/db'
import { ApiError, jsonError } from './api'
import { isInProcess } from './in-process-mark'
import { rememberPrincipal } from './request-principal'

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

/**
 * The one call a protected route makes. Throws a tagged 401/403 `withRoute` turns into JSON.
 * Pass `capability` to also require a named capability (owner sessions hold `*`, keys only what
 * their scopes allow).
 */
export function requirePrincipal(
  req: Request,
  opts: {
    capability?: string
    keySafe?: boolean
    workspaceId?: string
    allowMember?: boolean
  } = {},
): Principal {
  const r = resolvePrincipal(req)
  if (!r.ok) {
    const s = STATUS[r.refusal]
    throw new ApiError(s.status, s.text, undefined, s.code)
  }
  const p = r.principal
  // A key narrows what its owner could do and never widens it. A route admits a key only when it
  // says so with `keySafe` and names the capability the key must hold; a capability alone does not
  // admit one, and a route that never said refuses one. Each refusal is logged with the route and
  // the key's id - never the key itself - so an integration that relied on a bare call shows up as
  // a line in the log rather than as a bug report.
  if (p.via === 'api_key' && !(opts.keySafe === true && opts.capability)) {
    console.warn(
      '[api] key refused',
      JSON.stringify(
        logLine({
          itemId: new URL(req.url).pathname,
          action: 'api.key.refused',
          actorId: p.keyId ?? 'key',
          at: new Date().toISOString(),
          resultCode: 'session_required',
        }),
      ),
    )
    throw new ApiError(
      403,
      'A key cannot act here. Use a signed-in session.',
      { code: 'session_required' },
      'session_required',
    )
  }
  // A member may hold a session, but only a route that checks a seat for itself may act on one.
  // Every other route was safe because nobody but the owner could hold a session at all, and it
  // stays that way until it grows a check of its own.
  if (!p.isOwner && opts.allowMember !== true) {
    const s = STATUS.actor_not_owner
    throw new ApiError(s.status, s.text, undefined, s.code)
  }
  if (opts.capability && !hasCapability(p, opts.capability)) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
  // A key is pinned to its workspace: it may not act on another one.
  if (opts.workspaceId && p.workspaceId !== null && p.workspaceId !== opts.workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  // `readQuery` and `readJson` hold a key to its pin against the workspace the request names.
  rememberPrincipal(req, p)
  return p
}

/**
 * The principal plus proof of a seat in the workspace the request names.
 *
 * A session is not pinned to a workspace, so the seat is the check; a key is pinned, and
 * `requirePrincipal` already refuses a key pointed at another workspace before this runs.
 * Call it after `requirePrincipal` and after the workspace id is parsed, so an anonymous
 * request is refused for its identity (401) before its parameters are judged.
 */
export function requireWorkspaceMember(principal: Principal, workspaceId: string): Principal {
  // A key is pinned to one workspace and the pin is the whole of its reach. The seat lookup below
  // answers for the key's owner, who may hold a seat in many workspaces (and, for the install
  // owner, every page workspace), so without this a key could act outside the one it was made
  // for. A key principal always carries a pin; one with none is refused rather than let through.
  // Sessions carry no pin and are not touched by this.
  if (principal.via === 'api_key' && principal.workspaceId !== workspaceId)
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  if (!principalLookup().actorOwnsOrBelongs(principal.actorId, workspaceId))
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return principal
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
 */
export function assertClaim(principal: Principal, claimed: string | null | undefined): void {
  if (!claimMatches(principal, claimed)) {
    throw new ApiError(403, 'Not allowed', undefined, 'actor_mismatch')
  }
}

/**
 * For the workspace-admin routes, whose `actorId` names a workspace MEMBER row, not an account:
 * the session may act as that row only when the row carries the session's actor id. A row with no
 * actor id cannot be assumed by any session (403). A row that does not exist is left to the
 * service, which answers its own not-found.
 */
export function assertMemberClaim(
  principal: Principal,
  workspaceId: string,
  memberId: string | null | undefined,
): void {
  if (memberId == null) return
  const linked = memberActorId(workspaceId, memberId)
  if (linked === undefined) return
  if (linked === null || !claimMatches(principal, linked)) {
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

/**
 * Who is asking (lane L5, PRM-350 and the identity contract).
 *
 * Until this module nothing in the product knew who sent a request: routes read `actorId` from
 * the query or the body, so the value was whatever the client claimed. Here the principal comes
 * from evidence the server collected from the transport itself, never from the payload:
 *
 *   1. `in_process`  a request the native hub worker built inside the user's own webview. No
 *                    network is involved, and a network client cannot produce one (the web shell
 *                    marks the request object itself, not a header).
 *   2. `session`     the opaque token from the session cookie, looked up by its SHA-256 hash.
 *   3. `bearer`      an API key from the `Authorization` header.
 *
 * Network position is never identity: no `Host`, `Origin`, `X-Forwarded-For` or "is loopback"
 * input exists in this module on purpose. The first owner is made by a one-time pairing secret
 * (see ./pairing), not by whoever reaches the port first.
 *
 * Pure: the rows come in through `PrincipalLookup`, so core imports nothing from Node, Next or
 * the database and the same code serves the web server, the headless server and the hub worker.
 */
import { constantTimeEqual, sha256Hex, toBase64Url } from '../crypto-sync'
import { capabilitiesForScopes } from '../publicapi/scopes'
import { requestDecision, type AuthSession } from './session'

/** The one capability that stands for everything the owner may do. */
export const CAP_ALL = '*'

/**
 * The actor id every pre-auth row already uses (the client constant `ACTOR_ID = 'local'`). It is
 * only ever ADOPTED when the person explicitly says so while issuing a pairing (see ./pairing);
 * nothing in this module assigns it silently.
 */
export const LEGACY_ACTOR_ID = 'local'

export type PrincipalVia = 'in_process' | 'session' | 'api_key'

export interface Principal {
  actorId: string
  /** The workspace a key or session is pinned to, when it is. Routes still check membership. */
  workspaceId: string | null
  /** Capability names, or `['*']`. Narrowed by intersection, never widened. */
  capabilities: readonly string[]
  /**
   * True when this principal IS the install owner. Most routes have no per-workspace check of
   * their own and were safe only because no one else could hold a session, so they keep refusing a
   * member; the routes that do check a seat ask for one explicitly (`allowMember` in
   * `apps/web/src/lib/auth.ts`). This field is how they can tell the difference.
   */
  isOwner: boolean
  via: PrincipalVia
  sessionId?: string
  keyId?: string
  /**
   * For an `api_key`: the capabilities its scopes translate to, BEFORE the holder's seat narrows
   * them. `capabilities` is the intersection, so a key whose scopes grant `content.read` but whose
   * holder has no seat capability holds nothing - and a refusal that reads only `capabilities`
   * cannot tell that from a key that was minted without the scope, so it tells the caller to add a
   * scope it already has (#2861). Absent on every other principal.
   */
  scopeCapabilities?: readonly string[]
}

/** What the transport layer collected. It is built from the request object, never from its body. */
export interface PrincipalEvidence {
  /** True only for a request the in-process hub registered itself. */
  inProcess?: boolean
  /** The raw session cookie value, if any. */
  sessionToken?: string | null
  /** The raw `Authorization: Bearer` value without the scheme, if any. */
  bearerToken?: string | null
  /** The route being served, for the key's last-used stamp. */
  route?: string
}

export type KeyLookup =
  | { ok: true; actorId: string; workspaceId: string; scopes: readonly string[]; keyId: string }
  | { ok: false; reason: string }

/** The rows the resolver needs. The database layer implements it; tests use an object literal. */
export interface PrincipalLookup {
  /** The session whose stored token hash equals `tokenHash`, revoked or not. */
  sessionByTokenHash(tokenHash: string): AuthSession | null
  /** Note activity on a session (resets only the idle clock). */
  touchSession(id: string, nowIso: string): void
  /** Authenticate a key: hash compare, revoked, expired and removed-principal checks live here. */
  authenticateKey(presented: string, route: string, nowMs: number): KeyLookup
  /** The paired owner's actor id, or null before the first pairing. */
  ownerActorId(): string | null
  /** Whether this actor still has an active seat in the workspace (a removed member's key dies). */
  actorOwnsOrBelongs(actorId: string, workspaceId: string | null): boolean
  /** The holder's seat capabilities, or `['*']` for the install owner. */
  seatCapabilities(actorId: string, workspaceId: string | null): readonly string[]
}

export type PrincipalRefusal =
  | 'no_credentials'
  | 'owner_uninitialized'
  | 'session_unknown'
  | 'session_expired'
  | 'session_revoked'
  | 'key_refused'
  | 'actor_not_owner'

export type PrincipalResult =
  { ok: true; principal: Principal } | { ok: false; refusal: PrincipalRefusal; detail?: string }

/** Hash of a session token, domain separated so it cannot collide with key or pairing hashes. */
export function hashSessionToken(token: string): string {
  return sha256Hex(`session\n${token}`)
}

/** 256 random bits as base64url. The value is shown once, to the client; only its hash is kept. */
export function generateSessionToken(
  random: (n: number) => Uint8Array = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n)),
): string {
  return `lhs_${toBase64Url(random(32))}`
}

/** Cheap shape check so garbage never reaches the database. */
export function looksLikeSessionToken(value: string): boolean {
  return /^lhs_[A-Za-z0-9_-]{43}$/.test(value)
}

/**
 * Capability intersection (the narrowing rule). `*` is the identity; `area:*` covers `area:x`.
 * The result never contains anything not allowed by BOTH sides.
 */
export function intersectCapabilities(
  a: readonly string[],
  b: readonly string[],
): readonly string[] {
  const covers = (set: readonly string[], cap: string): boolean =>
    set.some(
      (c) => c === CAP_ALL || c === cap || (c.endsWith(':*') && cap.startsWith(c.slice(0, -1))),
    )
  const out = new Set<string>()
  for (const cap of a) if (covers(b, cap)) out.add(cap)
  for (const cap of b) if (covers(a, cap)) out.add(cap)
  return [...out].sort()
}

/** Does the principal hold this capability? */
export function hasCapability(p: Pick<Principal, 'capabilities'>, cap: string): boolean {
  return p.capabilities.some(
    (c) => c === CAP_ALL || c === cap || (c.endsWith(':*') && cap.startsWith(c.slice(0, -1))),
  )
}

/**
 * Resolve the principal. Order: in-process mark, session cookie, bearer. A presented but bad
 * credential is refused; it never falls through to a weaker one, so a stale cookie cannot be
 * rescued by an attacker-supplied header and vice versa.
 */
export function resolvePrincipal(
  evidence: PrincipalEvidence,
  lookup: PrincipalLookup,
  nowMs: number,
): PrincipalResult {
  const owner = lookup.ownerActorId()

  if (evidence.inProcess === true) {
    // Before the person has set this device up there is no owner to speak for. Refusing is the
    // honest answer; guessing `local` would be the silent adoption this design rules out.
    if (owner === null) return { ok: false, refusal: 'owner_uninitialized' }
    return {
      ok: true,
      principal: {
        actorId: owner,
        workspaceId: null,
        capabilities: [CAP_ALL],
        isOwner: true,
        via: 'in_process',
      },
    }
  }

  const token = evidence.sessionToken?.trim()
  if (token) {
    if (!looksLikeSessionToken(token)) return { ok: false, refusal: 'session_unknown' }
    const hash = hashSessionToken(token)
    const row = lookup.sessionByTokenHash(hash)
    // The hash is compared again in constant time so a lookup that matched on a prefix or a
    // collation quirk cannot authenticate.
    if (!row) return { ok: false, refusal: 'session_unknown' }
    // One decision drives both refusals: an ended session is refused on the very next request.
    const decision = requestDecision(row, nowMs)
    if (!decision.allow) {
      return {
        ok: false,
        refusal: decision.reason === 'revoked' ? 'session_revoked' : 'session_expired',
      }
    }
    if (owner === null) return { ok: false, refusal: 'actor_not_owner' }
    // A session speaks for the actor it belongs to. Until now only the install owner could hold
    // one, which made every other principal unreachable: a member of a page workspace could be
    // admitted by `principalActive` and still never reach a route.
    //
    // What the actor may DO comes from their seat, and from nothing else: a member's session carries
    // the capabilities of the seat they hold in the workspace it is pinned to (`seatCapabilities`),
    // which is the same set the roles screen shows them. It used to carry nothing at all, so a
    // member route that named a capability refused the member one line after `allowMember` let them
    // in, and the capability line could never be reached by anyone but the owner (#2860). The owner's
    // seat is `*`, so an owner's session is unchanged. A route that needs a row still checks the row
    // (PRM-002 rule 5, PRM-007): this settles what the actor holds, not what this request may touch.
    const isOwner = constantTimeEqual(row.actorId, owner)
    lookup.touchSession(row.id, new Date(nowMs).toISOString())
    return {
      ok: true,
      principal: {
        actorId: row.actorId,
        workspaceId: row.workspaceId ?? null,
        capabilities: isOwner
          ? [CAP_ALL]
          : lookup.seatCapabilities(row.actorId, row.workspaceId ?? null),
        isOwner,
        via: 'session',
        sessionId: row.id,
      },
    }
  }

  const bearer = evidence.bearerToken?.trim()
  if (bearer) {
    const key = lookup.authenticateKey(bearer, evidence.route ?? '', nowMs)
    if (!key.ok) return { ok: false, refusal: 'key_refused', detail: key.reason }
    if (!lookup.actorOwnsOrBelongs(key.actorId, key.workspaceId)) {
      return { ok: false, refusal: 'key_refused', detail: 'principal_removed' }
    }
    // A key can only narrow what its holder could do, never widen it. What it holds is not its
    // scope strings: a route asks for a workspace capability (`content.edit`), so the scopes are
    // translated through `SCOPE_CAPABILITIES` first. Without that translation a key answered "no"
    // to every capability a route named, and no route could be gated by a scope at all.
    //
    // The bound is the holder's SEAT, not owner-or-nothing. The install owner's seat is `*`, so
    // the scope intersection below lets an owner-issued key use only the capabilities its scopes
    // translate to. The key itself is never the owner: routes that rely on owner identity must
    // see `isOwner: false` and keys cannot inherit that identity from their issuer.
    const seat: readonly string[] =
      owner !== null && constantTimeEqual(key.actorId, owner)
        ? [CAP_ALL]
        : lookup.seatCapabilities(key.actorId, key.workspaceId)
    const granted = capabilitiesForScopes(key.scopes)
    return {
      ok: true,
      principal: {
        actorId: key.actorId,
        workspaceId: key.workspaceId,
        capabilities: intersectCapabilities(granted, seat),
        scopeCapabilities: granted,
        isOwner: false,
        via: 'api_key',
        keyId: key.keyId,
      },
    }
  }

  return { ok: false, refusal: 'no_credentials' }
}

/**
 * The transition rule for routes that still receive an identity field: a client may CLAIM an
 * actor, and the claim is only accepted when it equals the verified principal. Returns true when
 * the claim is absent or matches.
 */
export function claimMatches(
  principal: Pick<Principal, 'actorId'>,
  claimed: string | null | undefined,
): boolean {
  if (claimed === undefined || claimed === null || claimed === '') return true
  return constantTimeEqual(claimed, principal.actorId)
}

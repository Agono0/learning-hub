/**
 * Who is calling a social route. The caller is never taken from the request: the principal comes
 * from the session or token (`requirePrincipal`), and the learner-chosen alias is looked up for
 * that actor on the server. An alias, learner or player field in the request is only a claim and
 * is refused with 403 when it differs from the derived one. Aliases are display handles and
 * targets; they authenticate nothing.
 *
 * `@/lib/auth` (`requirePrincipal`) is owned by the identity lane. It returns
 * `{ actorId, workspaceId, capabilities }` and throws 401/403 ApiError when there is no valid
 * session or token. Nothing here stands in for it.
 */
import { getOnlineIdentity } from '@learning-hub/db/repos/online'
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import type { Principal } from '@learning-hub/core/auth/index'
import type { CapabilityId } from '@learning-hub/core/workspace/capabilities'
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export interface Caller {
  principal: Principal
  alias: string
}

/**
 * Request fields that always name the acting person. `learner` is not one of them: in the tutoring
 * routes it names the other person in the exchange, and the route that takes it as the acting
 * person (`ask`) checks it against the caller itself.
 */
const ACTOR_FIELDS = ['alias', 'player1Alias'] as const

/** The alias of the actor behind this request, or a refusal when the actor has no handle yet. */
export async function callerOf(req: Request, capability?: CapabilityId): Promise<Caller> {
  // `capability` is what the route needs to DO, and a staff surface passes it here so the call that
  // binds the alias also refuses a caller without it. `allowMember` is passed with it because a
  // seat is where a capability lives: without it `requirePrincipal` refuses every non-owner
  // session before the capability is read, which would make the gate mean "the owner" on every
  // social route.
  const principal = await requirePrincipal(req, capability ? { capability, allowMember: true } : {})
  const identity = getOnlineIdentity()
  // One owner per install (identity lane): online_identity holds the owner's handle. A principal
  // that is not the owner, such as a key scoped to another actor, has no handle here.
  const owner = getOwnerActorId()
  if (!owner || owner !== principal.actorId) {
    throw new ApiError(403, 'no handle for this account', undefined, 'no_handle')
  }
  const alias = identity.alias.trim()
  if (!alias) throw new ApiError(403, 'no handle for this account', undefined, 'no_handle')
  return { principal, alias }
}

/**
 * Checks the actor fields a body carries against the caller and writes the derived alias back, so
 * the rest of the route only ever sees the verified value.
 */
export async function bindCaller<B extends object>(
  req: Request,
  body: B,
  capability?: CapabilityId,
): Promise<Caller> {
  const caller = await callerOf(req, capability)
  const rec = body as Record<string, unknown>
  for (const key of ACTOR_FIELDS) {
    if (!(key in rec) || rec[key] === undefined) continue
    if (typeof rec[key] === 'string' && String(rec[key]).trim() !== caller.alias) {
      throw new ApiError(403, 'not your handle', undefined, 'alias_mismatch')
    }
    rec[key] = caller.alias
  }
  return caller
}

/** For GET routes: the caller's alias, and a refusal when `?alias=` is present and not theirs. */
export async function callerAlias(req: Request, capability?: CapabilityId): Promise<string> {
  const caller = await callerOf(req, capability)
  const claimed = new URL(req.url).searchParams.get('alias')
  if (claimed !== null && claimed.trim() !== '' && claimed.trim() !== caller.alias) {
    throw new ApiError(403, 'not your handle', undefined, 'alias_mismatch')
  }
  return caller.alias
}

/**
 * Returns the request with the caller's own handle filled in as `alias` when the body leaves it out
 * (or leaves it empty), so a page never has to know or send its own handle. A body that does name
 * an alias is passed through untouched and `bindCaller` still refuses it with 403 when it is not
 * the caller's. A body that is empty, not JSON or not an object is passed through as it came, so
 * the usual 400 answers are unchanged. The caller is resolved first, so no session is a 401.
 */
export async function withSessionAlias(req: Request, capability?: CapabilityId): Promise<Request> {
  const caller = await callerOf(req, capability)
  const text = await req.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return rebuilt(req, text)
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return rebuilt(req, text)
  const rec = parsed as Record<string, unknown>
  const given = rec['alias']
  if (given === undefined || (typeof given === 'string' && given.trim() === '')) {
    rec['alias'] = caller.alias
    return rebuilt(req, JSON.stringify(rec))
  }
  return rebuilt(req, text)
}

function rebuilt(req: Request, text: string): Request {
  const headers = new Headers(req.headers)
  headers.delete('content-length')
  return new Request(req.url, { method: req.method, headers, body: text })
}

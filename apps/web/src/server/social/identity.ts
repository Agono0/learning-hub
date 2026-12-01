/**
 * Who is calling a social route. The caller is never taken from the request: the principal comes
 * from the session or token (`requirePrincipal`), and the learner-chosen alias is looked up for
 * that actor on the server. An alias, learner or player field in the request is only a claim and
 * is refused with 403 when it differs from the derived one. Aliases are display handles and
 * targets; they authenticate nothing.
 *
 * Dependency: `@/lib/auth` (`requirePrincipal`) is owned by the identity lane. It returns
 * `{ actorId, workspaceId, capabilities }` and throws a 401 ApiError when no session or token is
 * present. Nothing here stands in for it.
 */
import { getOnlineIdentity } from '@learning-hub/db'
import { ApiError } from '@/lib/api'
import { requirePrincipal, type Principal } from '@/lib/auth'

export interface Caller {
  principal: Principal
  alias: string
}

/** Request fields that name the acting person. Fields naming another person are targets, not these. */
const ACTOR_FIELDS = ['alias', 'learner', 'player1Alias'] as const

/** The alias of the actor behind this request, or a refusal when the actor has no handle yet. */
export async function callerOf(req: Request): Promise<Caller> {
  const principal = await requirePrincipal(req)
  const identity = getOnlineIdentity()
  // Single alias store: online_identity holds the alias for the local actor. Another actor has no
  // handle here until the identity lane confirms a multi-actor model and a store for it.
  if (identity.userId !== principal.actorId) {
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
export async function bindCaller<B extends object>(req: Request, body: B): Promise<Caller> {
  const caller = await callerOf(req)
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
export async function callerAlias(req: Request): Promise<string> {
  const caller = await callerOf(req)
  const claimed = new URL(req.url).searchParams.get('alias')
  if (claimed !== null && claimed.trim() !== '' && claimed.trim() !== caller.alias) {
    throw new ApiError(403, 'not your handle', undefined, 'alias_mismatch')
  }
  return caller.alias
}

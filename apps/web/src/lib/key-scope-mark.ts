/**
 * Whether anything on this request read the key's own authority.
 *
 * A key's authority is the scopes it was minted with. A route that never reads them treats the key
 * as its owner: the owner's seat decides the rest, so the scopes bound nothing at all.
 *
 * The refusal for that cannot live inside `requirePrincipal`. Identity is resolved before a route
 * knows what it needs, and the helpers that do know - `pageScope`, `requirePageAccess`,
 * `requireKeyHolds`, `databaseScope` - resolve the principal again from inside themselves. A check
 * placed there therefore sees "no capability named yet" on every request: it refused every key on
 * every page route, and a page:read key stopped being able to read a page (#5718, 42 red tests).
 *
 * So the refusal lives where the request ends. Anything that reads a capability for this principal
 * marks it here, and `withRoute` answers 403 `key_route_ungated` when a key comes back from a
 * handler that marked nothing. The mark is per principal object; `requirePrincipal` returns the
 * same object for every call on one request, so a helper that only holds the principal can mark it
 * without being handed the request.
 */
import type { Principal } from '@learning-hub/core/auth/index'

const checked = new WeakSet<Principal>()

/** Something on this request read the key's authority, so the key is bounded by its scopes. */
export function markCapabilityChecked(principal: Principal): void {
  checked.add(principal)
}

/** Did anything on this request read the key's authority? */
export function wasCapabilityChecked(principal: Principal | null): boolean {
  return principal !== null && checked.has(principal)
}

/**
 * The one call a route makes when it will not take an API key.
 *
 * A key is admitted by identity, and what it may do is the scopes it was minted with. A route whose
 * credential is in the request itself - a share link's token, a form's public id - refuses a key
 * outright instead of bounding it: a key resolves to the account that minted it, so a request
 * carrying one would be recorded under the owner's account on a door that needs no account at all
 * (#2816, #5971). The generated key-route table reads this call as a bound (`scopes:refuseApiKey`),
 * the same answer `requireSessionPrincipal` gets, so such a route stops reading as a key admitted on
 * identity alone.
 *
 * It takes the principal rather than the request because `principalOf(req)` knows only what
 * `requirePrincipal` recorded, and a public route resolves the caller with `resolvePrincipal`, which
 * records nothing.
 *
 * It is not defined in `lib/api.ts`, and `withRoute` does not call it, because the generator reads
 * every route through that wrapper one level deep: a key-check call inside it makes the whole table
 * read `scopes:withRoute` and the per-route answer disappears. `withRoute` also keeps the literal
 * `key_route_ungated` in its own body, which is how the generator recognises the wrapper's
 * end-of-request backstop instead of reporting every unclassified route as a seat check. Both facts
 * are pinned by `apps/web/src/lib/key-route-policy.json` and the test that regenerates it.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError } from './api'

/** The answer a route gives a key it will not take. Shared with the wrapper's backstop in words. */
export const KEY_REFUSAL = {
  status: 403,
  text: 'This route does not accept keys',
  code: 'key_route_ungated',
} as const

export function refuseApiKey(principal: Principal | null | undefined): void {
  if (principal?.via === 'api_key')
    throw new ApiError(KEY_REFUSAL.status, KEY_REFUSAL.text, undefined, KEY_REFUSAL.code)
}

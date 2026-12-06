/**
 * The principal a request resolved to, remembered for that request only.
 *
 * `requirePrincipal` records the caller here. `readQuery` and `readJson` ask for it after they
 * parse, so a key pinned to one workspace is refused when the query or body names another, in one
 * place instead of in every handler that reads a `workspaceId`. A handler that never calls
 * `requirePrincipal` has nothing recorded and is not touched by this.
 *
 * The map is keyed by the Request object and holds it weakly: it keeps no state past the request.
 */
import type { Principal } from '@learning-hub/core/auth/index'

const resolved = new WeakMap<Request, Principal>()

export function rememberPrincipal(req: Request, principal: Principal): void {
  resolved.set(req, principal)
}

/** The principal `requirePrincipal` settled for this request, or null when none has run. */
export function principalOf(req: Request): Principal | null {
  return resolved.get(req) ?? null
}

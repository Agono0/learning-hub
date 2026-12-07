/**
 * The one rule every key-management route shares: a key may not manage keys (PAPI-002 rule 8).
 *
 * `requirePrincipal` answers "who is asking" and accepts a key, so a `Bearer` request reached
 * these routes and `setApiKeyScopes(..., { interactive: true })` took the caller's word that a
 * person was there. A key that can widen its own scopes is not bounded by them, so the interactive
 * surface is a session and nothing else: mint, narrow, rotate and revoke all answer 403
 * `session_required` to a key.
 *
 * The refusal is the same for every one of them on purpose. A key has no way to read or change the
 * set of keys in a workspace, which is the whole of the admin-only `key` resource in
 * `@learning-hub/core/publicapi`.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import type { CapabilityId } from '@learning-hub/core/workspace/capabilities'
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/**
 * A session and nothing else, for a route whose row is the caller's own rather than the
 * workspace's.
 *
 * `requirePrincipal` answers "who is asking" and accepts a key, so an own-data route that names no
 * capability is bounded by nothing at all: any key, whatever scope it was minted for, would read
 * and write the row as its owner. `requireSessionOnly` closes that - a key answers 403
 * `session_required` - while `allowMember` still admits a member session, because the row is named
 * by the verified actor in both cases.
 */
export function requireSessionOnly(
  req: Request,
  opts: {
    capability?: CapabilityId
    workspaceId?: string
    allowMember?: boolean
    /** What this route says instead of the generic sentence. The code never changes. */
    message?: string
  } = {},
): Principal {
  const { message, ...principalOpts } = opts
  const principal = requirePrincipal(req, principalOpts)
  if (principal.via === 'api_key')
    throw new ApiError(
      403,
      message ?? "This is your own data, not the workspace's. Use a signed-in session.",
      { code: 'session_required' },
      'session_required',
    )
  return principal
}

export function requireSessionPrincipal(
  req: Request,
  opts: { workspaceId?: string } = {},
): Principal {
  const principal = requirePrincipal(req, opts)
  if (principal.via === 'api_key')
    throw new ApiError(
      403,
      'A key cannot manage keys. Use a signed-in session.',
      { code: 'session_required' },
      'session_required',
    )
  return principal
}

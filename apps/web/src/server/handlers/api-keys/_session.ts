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
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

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

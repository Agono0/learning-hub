/**
 * Log policy (spec 27.101, ENC-1000 and ENC-1001).
 *
 * GET /api/vault/log-policy — the five fields a log line may carry, the two a debug line adds, the
 * five that are never written with the reason for each, the debug log's one hour, and the sentence
 * that says what a log without values is still good for. It reads the policy from the core module, so
 * the audit screen cannot drift from the rules.
 *
 * NOT public: this handler calls `requirePrincipal(req, { capability: 'vault.read' })`, so it answers 401
 * without a principal and 403 without the capability. An earlier docblock here said it was
 * declared PUBLIC_BY_DESIGN in the core `PUBLIC_ROUTES` table; it is not in that table, and the
 * handler never was public. The text is a static policy constant with no user data, which is what
 * made the claim look plausible - the route is still gated.
 */
import { logPolicy } from '@learning-hub/core/vault/logs'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'vault.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'vault.read' })
  return Response.json(logPolicy())
})

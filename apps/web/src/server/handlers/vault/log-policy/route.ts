/**
 * Log policy (spec 27.101, ENC-1000 and ENC-1001).
 *
 * GET /api/vault/log-policy — the five fields a log line may carry, the two a debug line adds, the
 * five that are never written with the reason for each, the debug log's one hour, and the sentence
 * that says what a log without values is still good for. It reads the policy from the core module, so
 * the audit screen cannot drift from the rules.
 *
 * GUARDED (api/vault/log-policy): requirePrincipal runs before the handler answers, which refuses a caller with
 * no principal (401) and a non-owner (403 actor_not_owner). The body is a static policy constant with no user data,
 * and the only consumer is the authenticated audit screen on /settings/log-redaction.
 */
import { logPolicy } from '@learning-hub/core/vault/logs'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'vault.read' })
  return Response.json(logPolicy())
})

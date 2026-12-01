/**
 * Log policy (spec 27.101, ENC-1000 and ENC-1001).
 *
 * GET /api/vault/log-policy — the five fields a log line may carry, the two a debug line adds, the
 * five that are never written with the reason for each, the debug log's one hour, and the sentence
 * that says what a log without values is still good for. It reads the policy from the core module, so
 * the audit screen cannot drift from the rules.
 */
import { logPolicy } from '@learning-hub/core/vault/logs'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json(logPolicy())
})

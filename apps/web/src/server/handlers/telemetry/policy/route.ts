/**
 * Telemetry policy (spec 27.17, ENC-164).
 *
 * GET /api/telemetry/policy — the four paths content could leave by, what each may carry, the crash
 * redaction list, and the quarterly sample sizes. It reads the core module, so the screen and the
 * rules cannot drift.
 */
import { CRASH_REDACTION_RULES, QUARTERLY_SAMPLE } from '@learning-hub/core/logging/scrub'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const PATHS = [
  { path: 'trace', allows: ['spanName', 'durationMs'], key: 'telemetry.path.trace' },
  {
    path: 'crash',
    allows: ['appVersion', 'platform', 'stack', 'sessionId'],
    key: 'telemetry.path.crash',
  },
  { path: 'analytics', allows: ['action'], key: 'telemetry.path.analytics' },
  {
    path: 'diagnosticLog',
    allows: ['itemId', 'action', 'actorId', 'at', 'resultCode'],
    key: 'telemetry.path.log',
  },
] as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    paths: PATHS.map((p) => ({ path: p.path, allows: [...p.allows], key: p.key })),
    redaction: CRASH_REDACTION_RULES.map((r) => ({ field: r.field, key: r.key })),
    sample: QUARTERLY_SAMPLE,
  })
})

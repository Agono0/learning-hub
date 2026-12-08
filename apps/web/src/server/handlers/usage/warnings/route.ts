/**
 * GET /api/usage/warnings — the fired approaching-limit warnings with their
 * per-member visibility (LMT-001, LMT-002; spec 15.24).
 *
 * A warning's number is the USE-001 count recorded when it fired (rule 2).
 * A dismissed threshold stays hidden for that member for the cycle, and a
 * share-1 fire never renders as a banner: at the wall the ENT-004 at-limit
 * state replaces it (LMT-002 rule 4).
 */
import { warningSentence, warningVisibleFor } from '@learning-hub/core/usage'
import { listWarningDismissals, listWarningFires } from '@learning-hub/db/repos/plan-lifecycle'
import { currentCycleByLimit } from '@/server/usage-readings'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const now = new Date().toISOString()
  const cycles = currentCycleByLimit('UTC', now)
  const byCycle = [...new Set(Object.values(cycles))]
  const warnings = []
  for (const cycle of byCycle) {
    const dismissals = listWarningDismissals('local', cycle)
    for (const fire of listWarningFires('local', cycle)) {
      const sentence = warningSentence(fire.limitKey, fire.usage, fire.limitValue, fire.share)
      const visible = warningVisibleFor(
        { limitKey: fire.limitKey, threshold: fire.share },
        dismissals,
        'local',
        cycle,
      )
      warnings.push({
        limitKey: fire.limitKey,
        share: fire.share,
        cycle,
        usage: fire.usage,
        limit: fire.limitValue,
        sentence,
        firedAt: fire.firedAt,
        visible,
      })
    }
  }
  return Response.json({ warnings, generatedAt: now })
})

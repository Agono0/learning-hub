/**
 * GET /api/automations/templates : the starter rule templates (AUA-003).
 *
 * Returns the catalog with each placeholder's label and explanation keys and the sample the
 * preview's dry run replays. Names and descriptions go out as i18n keys; the client
 * translates them in the lane catalog.
 *
 * Access (PRM-080, deny by default): same as the rules list it feeds - a workspace member.
 * The catalog is code, not data, so it carries nothing private; it is still not a public
 * surface, matching the rest of /api/automations.
 */
import { RULE_TEMPLATES } from '@learning-hub/core/automations'
import { withRoute } from '@/lib/api'
import { withAccess } from '@/server/route-access'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'workspace-member' } as const

export const GET = withRoute(withAccess(access, async (req: Request) => {
  requirePrincipal(req, { capability: 'automation.read' })
  return Response.json({
    templates: RULE_TEMPLATES.map((t) => ({
      id: t.id,
      version: t.version,
      nameKey: t.nameKey,
      descriptionKey: t.descriptionKey,
      writesPerEvent: t.writesPerEvent,
      placeholders: t.placeholders,
      sample: t.sample,
    })),
  })
}))

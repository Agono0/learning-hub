/**
 * GET /api/admin/health?workspaceId= — the workspace health summary (RPT-001, spec 15.09).
 *
 * Every row is read from the source that owns it, computed on read, and a source that
 * cannot be read shows unavailable instead of failing the page. The plan, meter and
 * member rows are read here; retention, webhooks and backup come back unavailable rather
 * than green, because this route does not read them.
 */
import { z } from 'zod'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { healthSummary } from '@learning-hub/core/reporting/health'
import { adminReadings } from '@/server/admin-console'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  /** The window timezone for meters; the screen sends the viewer's own. */
  tz: z.string().trim().min(1).max(60).default('UTC'),
})

export const GET = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req)
  const { workspaceId, tz } = readQuery(req, querySchema)
  // members.read, not just a session: these rows count seats and name meter states.
  const principal = requirePrincipal(req, { capability: 'members.read', workspaceId })
  // A capability on this install is not a seat in this workspace: without a live member row there
  // is nobody to show the workspace's numbers to.
  if (!memberIdForActor(workspaceId, principal.actorId))
    return Response.json(
      { error: 'You hold no seat in this workspace, so its health summary is not yours to read.' },
      { status: 403 },
    )
  const now = new Date().toISOString()
  const { readings, plan, details } = adminReadings({ workspaceId, tz, now })
  return Response.json({
    ...healthSummary({ computedAt: now, viewerIsAdmin: true, readings }),
    plan,
    details,
    unreadSources: ['retention', 'webhooks', 'backup'],
  })
})

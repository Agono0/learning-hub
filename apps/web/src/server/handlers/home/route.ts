/**
 * The workspace home (spec 04 PGS-550).
 *
 * GET /api/home?workspaceId=   the sections a person lands on: Continue, Today, Recent, Catch up
 * and whichever of Favorites, Reviews due and Reminders have something in them. The core decides
 * the order, the empty rule and the seven section cap; this route only supplies the pages.
 */
import { listStoredPages } from '@learning-hub/db'
import { localDateKey } from '@learning-hub/core/pages/daily'
import { buildHome } from '@learning-hub/core/pages/home'
import { withRoute } from '@/lib/api'
import { pageScope } from '../pages/route'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const workspaceId = pageScope(req)
  requireWorkspaceMember(principal, workspaceId)
  const now = Date.now()
  const pages = listStoredPages(workspaceId).filter((p) => p.deletedAt === null)
  const todayKey = localDateKey(new Date(now))
  const daily = pages.find((p) => String(p.properties.daily ?? '') === todayKey) ?? null
  const home = buildHome({
    pages: pages.map((p) => ({
      id: p.id,
      title: p.title,
      updatedAt: p.updatedAt,
      favorite: p.properties.favorite === true,
    })),
    daily: daily === null ? null : { id: daily.id, title: daily.title },
    todayKey,
    now,
  })
  return Response.json({ workspaceId, todayKey, ...home })
})

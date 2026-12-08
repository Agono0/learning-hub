/**
 * Graph history routes (spec 05.23): the graph at a date (KNW-371), the
 * growth statistics (KNW-373) and the clusters at a date (KNW-374).
 * Everything reads the local-only link event log through the db repos;
 * the routes only shape the response. Actor and scope come from the
 * server-side principal, never from client-supplied owner ids.
 */
import { z } from 'zod'
import { getDb } from '@learning-hub/db/client'
import { backfillLinkEvents, storedGraphAt } from '@learning-hub/db/repos/link-events'
import { workspacePages } from '@learning-hub/db/schema/24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'
import { eq } from 'drizzle-orm'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    /** Unix milliseconds or an ISO day; the date the graph is rebuilt for. */
    date: z.string().min(1),
  })
  .strict()

function parseDate(raw: string): number | null {
  const asNumber = Number(raw)
  if (Number.isFinite(asNumber) && asNumber > 0) return asNumber
  const parsed = Date.parse(raw)
  return Number.isNaN(parsed) ? null : parsed
}

/** Titles of pages created on or before the date (KNW-371 rule 7). */
function pageTitles(workspaceId: string, at: number): Map<string, string> {
  const rows = getDb()
    .select({
      id: workspacePages.id,
      title: workspacePages.title,
      createdAt: workspacePages.createdAt,
    })
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
  return new Map(rows.filter((p) => p.createdAt <= at).map((p) => [p.id, p.title]))
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  const at = parseDate(query.date)
  if (at === null) return Response.json({ error: 'Invalid date' }, { status: 400 })
  // The log only knows links recorded since it exists; the one-time
  // backfill marks the older stored links (KNW-370 rule 3).
  backfillLinkEvents(workspaceId, principal.actorId)
  const graph = storedGraphAt(workspaceId, at)
  const titles = pageTitles(workspaceId, at)
  const nodes = [...graph.nodeIds]
    .filter((id) => titles.has(id))
    .sort()
    .map((id) => ({ id, title: titles.get(id) ?? '' }))
  const keep = new Set(nodes.map((n) => n.id))
  return Response.json({
    date: new Date(at).toISOString(),
    incomplete: graph.incomplete,
    nodes,
    links: graph.links
      .filter((l) => keep.has(l.sourceId) && keep.has(l.targetId))
      .map((l) => ({
        sourceId: l.sourceId,
        targetId: l.targetId,
        sourceTitle: titles.get(l.sourceId) ?? '',
        targetTitle: titles.get(l.targetId) ?? '',
      })),
  })
})

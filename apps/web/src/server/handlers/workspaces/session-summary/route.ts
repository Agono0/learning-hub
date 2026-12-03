/**
 * GET /api/workspaces/session-summary?workspaceId= — per-member session counts and last activity
 * for the admin console (DVC-003 rule 2).
 *
 * Counts and times only. The member's actor id is used inside `memberSessionSummaries` to find the
 * sessions and never leaves the server, and neither does a place or a device: an admin sees how
 * many sessions a member has open and when they were last active, which is the whole of what the
 * rule allows.
 *
 * The workspace predicate lives in the query inside `memberSessionSummaries`, so the rows are
 * scoped even if a caller forgets to check. `requirePrincipal` below is the route's own gate on
 * top of that, not a substitute for it.
 */
import { z } from 'zod'
import { memberSessionSummaries } from '@learning-hub/db'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
})

export const GET = withRoute(async (req: Request) => {
  const q = readQuery(req, querySchema)
  requirePrincipal(req, { workspaceId: q.workspaceId })
  return Response.json(
    { members: memberSessionSummaries(q.workspaceId) },
    { headers: { 'cache-control': 'no-store' } },
  )
})

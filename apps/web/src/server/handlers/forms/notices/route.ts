/**
 * GET /api/forms/notices?since=ISO&workspaceId= — new, unread responses
 * grouped by form, for the owner notifier (FRS-003). Ids and times only; no
 * answer text is ever returned here (rule 6). The client decides digest or
 * immediate with the shared `planNotices` and gates delivery through the
 * notification center.
 */
import { z } from 'zod'
import { listNewResponsesSince } from '@learning-hub/db/repos/forms'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  since: z.string().datetime(),
  workspaceId: z.string().trim().min(1).max(200).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { since, workspaceId } = readQuery(req, querySchema)
  return Response.json({ groups: listNewResponsesSince(since, workspaceId) })
})

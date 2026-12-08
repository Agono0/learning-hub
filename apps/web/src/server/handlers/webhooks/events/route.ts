/**
 * GET /api/webhooks/events?workspaceId=&cursor=&limit=&types= : the pull side (WHK-005).
 * Oldest first, opaque cursor, 7 day retention. A bad cursor is a 422, never a odd page.
 */
import { z } from 'zod'
import * as webhooksRepo from '@learning-hub/db/repos/webhooks'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'webhooks.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  cursor: z.string().max(300).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  types: z.string().max(1000).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.read' })
  const q = readQuery(req, querySchema)
  requireSeat(principal, q.workspaceId)
  const res = webhooksRepo.readEvents(q.workspaceId, {
    ...(q.cursor ? { cursor: q.cursor } : {}),
    limit: q.limit,
    ...(q.types
      ? {
          types: q.types
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }
      : {}),
  })
  if ('error' in res) throw new ApiError(422, 'That cursor is not valid', { code: 'bad_cursor' })
  return Response.json({ events: res.events, nextCursor: res.next })
})

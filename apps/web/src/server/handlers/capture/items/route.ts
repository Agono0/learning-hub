/**
 * GET /api/capture/items?state=new|accepted|deferred|discarded&today=YYYY-MM-DD
 *
 * The capture inbox (ITG-001): synced quick captures with their triage state. Without `state` every
 * capture except discarded ones is returned; `today` is the caller's local date, used to bring a
 * deferred capture back as new on its day. The legacy /api/hud/capture route is unchanged.
 */
import { z } from 'zod'
import { inboxCounts, listInbox } from '@learning-hub/db/repos/capture-inbox'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.read' } as const

const query = z.object({
  state: z.enum(['new', 'accepted', 'deferred', 'discarded']).optional(),
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  // The reader's own zone, so "cleared today" is their day and not the UTC date part (ITG-007 rule 1).
  tz: z.string().min(1).max(64).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.read' })
  const params = new URL(req.url).searchParams
  const parsed = query.safeParse({
    state: params.get('state') ?? undefined,
    today: params.get('today') ?? undefined,
    tz: params.get('tz') ?? undefined,
  })
  if (!parsed.success) throw new ApiError(400, 'state or today is not valid')
  // ITG-007: the empty state's sentence is about the whole inbox, so the counts ride with every page.
  return Response.json({
    items: listInbox(principal, { state: parsed.data.state, today: parsed.data.today }),
    counts: inboxCounts(principal, { today: parsed.data.today, tz: parsed.data.tz }),
  })
})

import { and, desc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'study.state'],
} as const

/** GET /api/focus — recent sessions (newest first) + the currently running one. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // A block belongs to the actor who started it - the rule `focus/[id]` already states (#7089) and
  // the column's own comment records. Both reads below were the install's: the list was its last
  // twenty sessions, task, notes and mood included, and `running` was whichever open block was
  // newest anywhere, so a member's app restored somebody else's live session (#8236).
  const rows = db
    .select()
    .from(focusSessions)
    .where(eq(focusSessions.actorId, principal.actorId))
    .orderBy(desc(focusSessions.startedAt))
    .limit(20)
    .all()
  // "running" = not completed AND not ended; abandoned/exited sessions keep
  // completed=false but have endedAt, and must not be restored as live.
  const running =
    db
      .select()
      .from(focusSessions)
      .where(
        and(
          eq(focusSessions.actorId, principal.actorId),
          eq(focusSessions.completed, false),
          isNull(focusSessions.endedAt),
        ),
      )
      .orderBy(desc(focusSessions.id))
      .limit(1)
      .get() ?? null
  return Response.json({ sessions: rows, running })
})

const startSessionSchema = z.object({
  plannedMinutes: z
    .number()
    .min(1, 'plannedMinutes must be between 1 and 600')
    .max(600, 'plannedMinutes must be between 1 and 600'),
  type: z.enum(['pomodoro', 'deep', 'custom']).optional(),
  task: z.string().optional(),
  /** #2311: the phone-protocol ticks, recorded with the session. Unknown ids are dropped. */
  protocol: z.record(z.string(), z.boolean()).optional(),
})

/** POST /api/focus { plannedMinutes, type?, task? } — start a session. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, startSessionSchema)
  const task = body.task?.trim() || null

  const [row] = db
    .insert(focusSessions)
    .values({
      startedAt: new Date().toISOString(),
      plannedMinutes: body.plannedMinutes,
      // Who the block belongs to, from the session that started it, never from the body. A mint pays
      // only the actor a block is recorded against, and a block with no actor cannot be proved to be
      // anyone's, so it is unmintable rather than claimable.
      actorId: principal.actorId,
      workspaceId: principal.workspaceId ?? '',
      type: body.type ?? 'pomodoro',
      task,
      protocol: body.protocol ?? null,
    })
    .returning()
    .all()
  return Response.json({ session: row }, { status: 201 })
})

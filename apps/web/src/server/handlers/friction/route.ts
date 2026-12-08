import { and, desc, eq, isNull, or } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { frictionEvents } from '@learning-hub/db/schema/08-addiction-helper'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ownerSeat } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * GET /api/friction — recent gate outcomes (for the honesty log).
 *
 * The caller's own twenty, not the install's (#8244). A reflection is free text someone typed at the
 * moment a gate stopped them, and the row could not say whose it was until 808 gave it an actor.
 */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const seat = ownerSeat(principal)
  const rows = db
    .select()
    .from(frictionEvents)
    .where(
      seat.includeUnowned
        ? or(eq(frictionEvents.actorId, seat.actorId), isNull(frictionEvents.actorId))
        : eq(frictionEvents.actorId, seat.actorId),
    )
    .orderBy(desc(frictionEvents.createdAt))
    .limit(20)
    .all()
  return Response.json({ events: rows })
})

const frictionSchema = z.object({
  trigger: z.enum(['break_focus', 'relapse', 'distraction'], {
    message: 'trigger must be break_focus | relapse | distraction',
  }),
  proceeded: z.boolean().optional(),
  reflection: z.string().optional(),
  sessionId: z.number().int().positive().optional(),
  delaySec: z.number().min(0).optional(),
})

/**
 * POST /api/friction { trigger, proceeded, reflection?, sessionId?, delaySec? }
 * — persist the outcome of a full friction-gate run. Append-only.
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, frictionSchema)
  const proceeded = body.proceeded === true
  const reflection = body.reflection?.trim() || null
  const delaySec = body.delaySec !== undefined ? Math.round(body.delaySec) : 10

  if (proceeded && !reflection) {
    return Response.json({ error: 'Proceeding requires the written reflection.' }, { status: 400 })
  }

  const [row] = db
    .insert(frictionEvents)
    .values({
      trigger: body.trigger,
      proceeded,
      reflection,
      sessionId: body.sessionId ?? null,
      delaySec,
      // Stamped from the principal, never the body (#8244).
      actorId: principal.actorId,
    })
    .returning()
    .all()
  return Response.json({ event: row }, { status: 201 })
})

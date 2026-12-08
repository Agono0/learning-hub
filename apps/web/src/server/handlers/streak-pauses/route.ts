/**
 * /api/streak-pauses (CAL-005). GET lists live pauses. POST adds one: the
 * server works out "today" in the caller's named zone and applies the core
 * rules, so a client cannot bypass the no-retroactive-pause or length limits.
 * DELETE ?id= ends a pause (soft delete). PUT { id } clears that tombstone,
 * so an ended pause can come back.
 */
import { z } from 'zod'
import { dayKeyInZone, isValidZone } from '@learning-hub/core/time-prefs/zone'
import { addPause, listPauses, removePause, restorePause } from '@learning-hub/db/repos/time-prefs'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const restoreSchema = z.object({ id: z.number().int().positive() })
const addSchema = z.object({
  startDate: dayKey,
  endDate: dayKey,
  habitId: z.number().int().positive().nullable().optional(),
  zone: z.string().max(64),
  dayStartHour: z.number().int().min(0).max(6).default(0),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, pauses: listPauses() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, addSchema)
  if (!isValidZone(body.zone)) throw new ApiError(400, 'Unknown time zone')
  const today = dayKeyInZone(new Date(), body.zone, body.dayStartHour)
  const res = addPause(body, today)
  if (!res.ok) return jsonError(422, res.problem)
  return Response.json({ ok: true, id: res.id, pauses: listPauses() })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = Number(new URL(req.url).searchParams.get('id'))
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'id is required')
  return Response.json({ ok: removePause(id), pauses: listPauses() })
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, restoreSchema)
  const restored = restorePause(body.id)
  return Response.json({ ok: restored, pauses: listPauses() }, { status: restored ? 200 : 404 })
})

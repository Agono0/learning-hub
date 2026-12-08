/**
 * /api/notifications/snooze (NTF-009). POST snoozes an item: the server works
 * out the return time from the preset in the caller's zone (core `snoozeUntil`)
 * and refuses time-sensitive channels. GET lists waiting snoozes and which are
 * due. PATCH marks one returned (once). DELETE cancels a waiting snooze.
 */
import { z } from 'zod'
import { DND_PRESETS } from '@learning-hub/core/notification-center'
import { getNotificationPrefsQuietEnd } from '@learning-hub/core/notification-center/gate'
import { snoozeUntil } from '@learning-hub/core/notification-center/gate'
import { isValidZone } from '@learning-hub/core/time-prefs/zone'
import { getNotificationPrefs } from '@learning-hub/db/repos/notification-center'
import {
  addSnooze,
  cancelSnooze,
  listDueSnoozes,
  listPendingSnoozes,
  markSnoozeRedelivered,
} from '@learning-hub/db/repos/notification-snoozes'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const addSchema = z.object({
  channel: z.string().max(40),
  title: z.string().min(1).max(200),
  body: z.string().max(500).default(''),
  actionUrl: z.string().max(500).nullable().default(null),
  preset: z.enum(DND_PRESETS),
  zone: z.string().max(64),
})
const idSchema = z.object({ id: z.number().int().positive() })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const now = new Date()
  return Response.json({
    ok: true,
    snoozes: listPendingSnoozes(),
    due: listDueSnoozes(now),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, addSchema)
  if (!isValidZone(body.zone)) throw new ApiError(400, 'Unknown time zone')
  const prefs = getNotificationPrefs()
  const until = snoozeUntil(body.preset, new Date(), body.zone, getNotificationPrefsQuietEnd(prefs))
  const res = addSnooze({ ...body, until: until.toISOString() })
  if (!res.ok) return jsonError(422, res.problem)
  return Response.json({ ok: true, snooze: res.snooze, snoozes: listPendingSnoozes() })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await readJson(req, idSchema)
  return Response.json({ ok: markSnoozeRedelivered(id, new Date()) })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = Number(new URL(req.url).searchParams.get('id'))
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'id is required')
  return Response.json({ ok: cancelSnooze(id, new Date()), snoozes: listPendingSnoozes() })
})

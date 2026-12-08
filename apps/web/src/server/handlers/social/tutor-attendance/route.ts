/**
 * /api/social/tutor-attendance: join a tutoring session room inside its window, cancel before the
 * start, and read the attendance record (spec SOC-403, SOC-408). Attendance is the join the room
 * recorded, never a checkbox. The record holds no price, fee or refund and nothing that was said.
 */
import { z } from 'zod'
import {
  attendanceView,
  cancelSessionBooking,
  joinSessionRoom,
  requestPauseFor,
} from '@learning-hub/db/repos/tutor-attendance'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const alias = z.string().trim().min(1).max(60)
const sessionId = z.string().min(1).max(64)

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('join'), alias, sessionId }),
  z.object({ action: z.literal('cancel'), alias, sessionId }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  not_party: 403,
  cancelled: 409,
  too_early: 409,
  closed: 409,
  already_started: 409,
  already_cancelled: 409,
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const who = await callerAlias(req)
  const params = new URL(req.url).searchParams
  // The caller's own pause on new requests, with its end and the count behind it (SOC-408 rule 5).
  if (params.get('pause') === '1') {
    return Response.json({ ok: true, pause: requestPauseFor(who, Date.now()) })
  }
  const id = params.get('sessionId')
  if (!id) throw new ApiError(400, 'sessionId is required', undefined, 'bad_request')
  const view = attendanceView(id, who, Date.now())
  return view
    ? Response.json({ ok: true, attendance: view })
    : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  if (body.action === 'join') {
    const res = joinSessionRoom(body.sessionId, body.alias, now)
    return res.ok ? Response.json({ ok: true, late: res.late }) : fail(res.error)
  }
  const res = cancelSessionBooking(body.sessionId, body.alias, now)
  return res.ok ? Response.json({ ok: true, kind: res.kind }) : fail(res.error)
})

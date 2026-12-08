/**
 * /api/social/guild-leaving: a leader handing the group over or closing it (spec SOC-1805). A
 * leader with someone to hand to promotes them in the same flow; with nobody to hand to the choice
 * is closing or staying, and closing needs a confirmation that names what happens to members. A
 * closed group stops messages, keeps its history readable for 30 days, and members are told once.
 */
import { z } from 'zod'
import { closureOf, leaveAsLeader, leavingState } from '@learning-hub/db/repos/guild-leaving'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, callerAlias, withSessionAlias } from '@/server/social/identity'
import { suspensionRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('leave'), guildId, alias, successor: z.string().trim().max(60) }),
  z.object({ action: z.literal('close'), guildId, alias, confirmed: z.boolean() }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  leaderless: 409,
  no_successor: 400,
  confirm_required: 400,
  not_leader: 403,
  already_closed: 409,
}

export const GET = withRoute(async (req: Request) => {
  await callerAlias(req)
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  if (!Number.isInteger(gid) || gid <= 0) {
    return Response.json({ ok: false, error: 'pass guildId' }, { status: 400 })
  }
  return Response.json({ ok: true, state: leavingState(gid), closure: closureOf(gid) })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  const blocked = suspensionRefusal(body.guildId, body.alias, now)
  if (blocked) {
    return Response.json(
      { ok: false, error: blocked.error, detail: blocked.detail },
      { status: blocked.status },
    )
  }
  const res =
    body.action === 'close'
      ? leaveAsLeader(
          { guildId: body.guildId, actor: body.alias, close: true, confirmed: body.confirmed },
          now,
        )
      : leaveAsLeader({ guildId: body.guildId, actor: body.alias, successor: body.successor }, now)
  return res.ok
    ? Response.json({
        ok: true,
        closed: res.closed,
        notice: res.notice,
        closure: closureOf(body.guildId),
      })
    : fail(res.error)
})

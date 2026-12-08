/**
 * /api/social/guild-waitlist: join when there is room, take a place in line when there is not,
 * and let a leader set the member limit (spec SOC-1607). A place freed by someone leaving is
 * offered to the next person and held for the window in the core rules.
 */
import { z } from 'zod'
import {
  acceptOfferedPlace,
  joinGuildWithWaitlist,
  leaveWaitlistFor,
  listWaitlist,
  setGuildMemberLimit,
} from '@learning-hub/db/repos/guild-waitlist'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { limitRefusal, suspensionRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('join'), guildId, alias }),
  z.object({ action: z.literal('leave'), guildId, alias }),
  z.object({ action: z.literal('accept'), guildId, alias }),
  z.object({ action: z.literal('limit'), guildId, alias, limit: z.number().int().nullable() }),
])

const STATUS: Record<string, number> = {
  no_guild: 404,
  needs_request: 409,
  not_offered: 409,
  full: 409,
  forbidden: 403,
  bad_limit: 400,
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  if (!Number.isInteger(gid) || gid <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const list = listWaitlist(gid, Date.now())
  if (list === null) return Response.json({ ok: false, error: 'no_guild' }, { status: 404 })
  const mine = list.rows.find((r) => r.alias === who) ?? null
  return Response.json({
    ok: true,
    rows: list.rows,
    memberCount: list.memberCount,
    limit: list.limit,
    mine: mine ? { position: mine.position, offered: mine.offeredAt !== null } : null,
  })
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

  // A suspension blocks every write here: joining, accepting a place and setting the limit.
  const blocked = suspensionRefusal(body.guildId, body.alias, now)
  if (blocked) {
    return Response.json(
      { ok: false, error: blocked.error, detail: blocked.detail },
      { status: blocked.status },
    )
  }

  if (body.action === 'join') {
    const over = limitRefusal(body.alias, 'join_request', now)
    if (over) {
      return Response.json(
        { ok: false, error: over.error, detail: over.detail },
        { status: over.status },
      )
    }
    const res = joinGuildWithWaitlist(body.guildId, body.alias, now)
    return res.ok ? Response.json({ ...res }) : fail(res.error)
  }
  if (body.action === 'leave') {
    return leaveWaitlistFor(body.guildId, body.alias)
      ? Response.json({ ok: true })
      : fail({ code: 'not_offered' })
  }
  if (body.action === 'accept') {
    const res = acceptOfferedPlace(body.guildId, body.alias, now)
    return res.ok ? Response.json({ ok: true }) : fail(res.error)
  }
  const res = setGuildMemberLimit(body.guildId, body.alias, body.limit, now)
  return res.ok ? Response.json({ ok: true, admitted: res.admitted }) : fail(res.error)
})

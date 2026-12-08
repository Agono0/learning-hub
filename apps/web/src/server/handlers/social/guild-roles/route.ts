/**
 * /api/social/guild-roles: roles, promote and demote, officer mutes and the moderation log
 * (spec SOC-1801 to 1804). Every action is checked on the server by @learning-hub/core/groups, so
 * a hidden button is never the only guard. A refusal never names the target's current role.
 */
import { z } from 'zod'
import {
  demoteMember,
  listGuildModLog,
  listRoleMembers,
  muteMember,
  myGuildStanding,
  promoteMember,
} from '@learning-hub/db/repos/guild-roles'
import { allowedActions } from '@learning-hub/core/groups'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { suspensionRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('promote'),
    guildId,
    alias,
    target: alias,
    to: z.enum(['officer', 'leader']),
  }),
  z.object({ action: z.literal('demote'), guildId, alias, target: alias }),
  z.object({ action: z.literal('mute'), guildId, alias, target: alias, period: z.string().max(8) }),
])

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `mute_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

/** GET ?guildId=&alias= returns the roster with roles, my standing, my allowed actions, and the log for staff. */
export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  if (!Number.isInteger(gid) || gid <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const standing = myGuildStanding(gid, who, Date.now())
  if (!standing) return Response.json({ ok: false, error: 'not a member' }, { status: 404 })
  return Response.json({
    ok: true,
    me: standing,
    allowed: allowedActions(standing.role),
    members: listRoleMembers(gid),
    log: listGuildModLog(gid, who),
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: unknown, status: number) =>
    Response.json(
      { ok: false, error: (error as { code?: string }).code ?? 'failed', detail: error },
      { status },
    )

  const blocked = suspensionRefusal(body.guildId, body.alias, now)
  if (blocked) {
    return Response.json(
      { ok: false, error: blocked.error, detail: blocked.detail },
      { status: blocked.status },
    )
  }
  if (body.action === 'promote') {
    const res = promoteMember(body.guildId, body.alias, body.target, body.to, now)
    return res.ok
      ? Response.json({ ok: true, announce: res.change.announce })
      : fail(res.error, res.error.code === 'forbidden' ? 403 : 409)
  }
  if (body.action === 'demote') {
    const res = demoteMember(body.guildId, body.alias, body.target, now)
    // A demotion is told only to the person, so nothing is announced to the group.
    return res.ok
      ? Response.json({ ok: true, announce: null })
      : fail(res.error, res.error.code === 'forbidden' ? 403 : 409)
  }
  const res = muteMember({
    guildId: body.guildId,
    actor: body.alias,
    target: body.target,
    period: body.period,
    id: newId(),
    now,
  })
  return res.ok
    ? Response.json({ ok: true, endsAt: res.mute.endsAt })
    : fail(res.error, res.error.code === 'forbidden' ? 403 : 409)
})

/**
 * /api/social/room-codes: the readable code on the room screen and joining by a code read aloud
 * (spec SOC-803). A code avoids the confusable characters, ignores case, spaces and hyphens, is not
 * reused for 24 hours after its room closes, waits after five wrong attempts in a minute, and a
 * wrong code never says whether a room once existed.
 */
import { z } from 'zod'
import { canReadLog } from '@learning-hub/db/repos/moderation-log'
import { codeFor, issueCode, joinByCode, releaseCode } from '@learning-hub/db/repos/room-codes'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, callerAlias, withSessionAlias } from '@/server/social/identity'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('issue'), guildId, alias }),
  z.object({ action: z.literal('release'), guildId, alias }),
  z.object({ action: z.literal('join'), alias, code: z.string().trim().min(1).max(32) }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  too_many_attempts: 429,
  not_allowed: 403,
}

export const GET = withRoute(async (req: Request) => {
  await callerAlias(req)
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  if (!Number.isInteger(gid) || gid <= 0) {
    return Response.json({ ok: false, error: 'pass guildId' }, { status: 400 })
  }
  return Response.json({ ok: true, code: codeFor(gid) })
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

  if (body.action === 'join') {
    const res = joinByCode({ actor: body.alias, code: body.code }, now)
    return res.ok ? Response.json({ ok: true, guildId: res.guildId }) : fail(res.error)
  }
  // Issuing or releasing a code belongs to the room's moderators.
  if (!canReadLog(body.guildId, body.alias)) return fail({ code: 'not_allowed' })
  if (body.action === 'release') {
    const res = releaseCode({ guildId: body.guildId }, now)
    return Response.json({ ok: true, released: res.released })
  }
  const res = issueCode({ guildId: body.guildId }, now)
  return Response.json({ ok: true, code: res.code })
})

/**
 * /api/social/presence: who is in the room right now (spec SOC-801). Presence is a connection beat
 * that goes stale in 60 seconds and is deleted, never a last seen time; a hidden person sees others
 * without being listed; the list is capped with the rest as a count; and no league or report reads
 * this surface.
 */
import { z } from 'zod'
import { beat, leave, presenceFor, setHidden } from '@learning-hub/db/repos/presence'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('beat'), guildId, alias }),
  z.object({ action: z.literal('leave'), guildId, alias }),
  z.object({ action: z.literal('hide'), guildId, alias, hidden: z.boolean() }),
])

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  if (!Number.isInteger(gid) || gid <= 0) {
    return Response.json({ ok: false, error: 'pass guildId' }, { status: 400 })
  }
  const now = Date.now()
  return Response.json({
    ok: true,
    presence: presenceFor({ guildId: gid, viewer: who || 'nobody' }, now),
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  if (body.action === 'beat') beat({ guildId: body.guildId, alias: body.alias }, now)
  else if (body.action === 'leave') leave({ guildId: body.guildId, alias: body.alias })
  else setHidden({ guildId: body.guildId, alias: body.alias, hidden: body.hidden }, now)
  return Response.json({
    ok: true,
    presence: presenceFor({ guildId: body.guildId, viewer: body.alias }, now),
  })
})

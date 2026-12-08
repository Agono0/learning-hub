/**
 * /api/social/moderation-log: the guild's moderation log and the account owner's own history
 * (spec SOC-506). The log is append-only, reading a reported snapshot is itself logged, and the
 * owner sees the actor reduced to a role and a short id. Both directions refuse until the server can
 * verify who is asking (see @/server/authority): an alias from the client is not an identity, and the
 * log is other people's private record.
 */
import { z } from 'zod'
import {
  canReadLog,
  logForAccount,
  logForGuild,
  readSnapshot,
} from '@learning-hub/db/repos/moderation-log'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { callerRefusal } from '@/server/authority'

export const access = { public: false, scope: 'actor', capability: 'channel.moderate' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.object({
  action: z.literal('read_snapshot'),
  guildId,
  alias,
  targetKind: z.string().trim().min(1).max(40),
  targetId: z.string().trim().min(1).max(120),
})

const STATUS: Record<string, number> = {
  not_moderator: 403,
  not_found: 404,
  reason_required: 400,
  bad_kind: 400,
  target_required: 400,
  senior_only: 403,
  own_case: 403,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `ml_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  // The log carries other people's moderation records, and the alias is not a verified identity.
  const refusal = callerRefusal(req, 'Reading the moderation log')
  if (refusal) return refusal
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req, 'channel.moderate')
  if (!Number.isInteger(gid) || gid <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const canRead = canReadLog(gid, who)
  return Response.json({
    ok: true,
    canRead,
    log: canRead ? logForGuild(gid, who) : null,
    mine: logForAccount(gid, who),
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req, 'channel.moderate'), bodySchema)
  const snapshotRefusal = callerRefusal(req, 'Reading a reported snapshot')
  if (snapshotRefusal) return snapshotRefusal
  await bindCaller(req, body)
  const res = readSnapshot({ ...body, id: newId(), actorId: body.alias }, Date.now())
  return res.ok
    ? Response.json({ ok: true })
    : Response.json(
        { ok: false, error: res.error.code, detail: res.error },
        { status: STATUS[res.error.code] ?? 400 },
      )
})

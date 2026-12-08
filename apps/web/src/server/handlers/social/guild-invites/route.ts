/**
 * /api/social/guild-invites: invites, join by code, join requests, the waiting list and a checked
 * leave for study guilds (spec SOC-1601 to 1607). The rules live in @learning-hub/core/groups and
 * the storage in the guild-invites repo. A code is returned once, at creation, and never stored.
 */
import { z } from 'zod'
import {
  createGuildInvite,
  decideGuildJoinRequest,
  joinGuildByCode,
  leaveGuildChecked,
  listGuildInvites,
  revokeGuildInvite,
} from '@learning-hub/db/repos/guild-invites'
import { INVITE_CODE_LENGTH } from '@learning-hub/core/groups'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { limitRefusal, suspensionRefusal } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    guildId: z.number().int().positive(),
    alias,
    lifetimeHours: z
      .number()
      .min(1 / 60)
      .max(168),
    maxUses: z.number().int().min(1).max(20).optional(),
    role: z.enum(['member', 'officer']).optional(),
  }),
  z.object({ action: z.literal('revoke'), inviteId: z.string().min(1).max(64), alias }),
  z.object({ action: z.literal('join'), alias, code: z.string().trim().min(1).max(32) }),
  z.object({
    action: z.literal('decide'),
    requestId: z.string().min(1).max(64),
    alias,
    decision: z.enum(['approved', 'declined']),
    reason: z.string().trim().max(200).optional(),
  }),
  z.object({ action: z.literal('leave'), alias, successor: alias.optional() }),
])

const digest = (code: string) => sha256Hex(code)

function newId(prefix: string): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

function randoms(n: number): number[] {
  const b = new Uint32Array(n)
  globalThis.crypto.getRandomValues(b)
  return Array.from(b, (x) => x / 0x1_0000_0000)
}

/** GET ?guildId=&alias= lists a guild's invites for a leader or officer. No code is ever listed. */
export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const guildId = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  if (!Number.isInteger(guildId) || guildId <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const rows = listGuildInvites(guildId, who, Date.now())
  if (rows === null) return Response.json({ ok: false, error: 'not allowed' }, { status: 403 })
  return Response.json({ ok: true, invites: rows })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()

  if (body.action === 'create') {
    const blocked = suspensionRefusal(body.guildId, body.alias, now)
    if (blocked) {
      return Response.json(
        { ok: false, error: blocked.error, detail: blocked.detail },
        { status: blocked.status },
      )
    }
    const over = limitRefusal(body.alias, 'join_request', now)
    if (over) {
      return Response.json(
        { ok: false, error: over.error, detail: over.detail },
        { status: over.status },
      )
    }
    const res = createGuildInvite({
      guildId: body.guildId,
      byAlias: body.alias,
      lifetimeMs: Math.round(body.lifetimeHours * 3_600_000),
      maxUses: body.maxUses,
      role: body.role,
      id: newId('inv'),
      randoms: randoms(INVITE_CODE_LENGTH),
      digest,
      now,
    })
    if (!res.ok) {
      const status =
        res.error.code === 'not_allowed' ? 403 : res.error.code === 'no_guild' ? 404 : 400
      return Response.json({ ok: false, error: res.error }, { status })
    }
    return Response.json({ ok: true, code: res.code, inviteId: res.inviteId })
  }

  if (body.action === 'revoke') {
    if (!revokeGuildInvite(body.inviteId, body.alias, now)) {
      return Response.json({ ok: false, error: 'not allowed' }, { status: 403 })
    }
    return Response.json({ ok: true })
  }

  if (body.action === 'join') {
    const res = joinGuildByCode({
      alias: body.alias,
      typedCode: body.code,
      digest,
      requestId: newId('req'),
      now,
    })
    // A wrong, expired, used or revoked code all look the same.
    if (res.result === 'not_found') {
      return Response.json({ ok: false, error: 'That code did not work.' }, { status: 404 })
    }
    return Response.json({ ok: true, ...res })
  }

  if (body.action === 'decide') {
    const res = decideGuildJoinRequest(body.requestId, body.alias, body.decision, now, body.reason)
    if (!res.ok) return Response.json({ ok: false, error: res.error }, { status: 403 })
    return Response.json({ ok: true, state: res.state })
  }

  const res = leaveGuildChecked(body.alias, body.successor)
  if (!res.ok) return Response.json({ ok: false, error: res.error }, { status: 409 })
  // PLN-233 rule 3: the share stays live and the leaver is told, with the share id the withdraw
  // endpoint takes. The sentence the leaving screen shows is copy and is not written here.
  return Response.json({ ok: true, liveGroupShares: res.liveGroupShares })
})

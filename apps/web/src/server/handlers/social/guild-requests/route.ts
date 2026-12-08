/**
 * /api/social/guild-requests: ask to join a guild that approves joins, and let a leader or an
 * officer decide (spec SOC-1605). An undecided request expires after the window in the core rules.
 */
import { z } from 'zod'
import {
  decideJoinRequest,
  joinApprovalOf,
  listJoinRequests,
  requestToJoin,
  setJoinApproval,
} from '@learning-hub/db/repos/guild-requests'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'
import { guardWrite } from '@/server/social/write-guard'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('request'),
    guildId,
    alias,
    inviteId: z.string().trim().min(1).max(64).default('open'),
    role: z.enum(['member', 'officer']).default('member'),
  }),
  z.object({
    action: z.literal('decide'),
    requestId: z.string().min(1).max(64),
    alias,
    decision: z.enum(['approved', 'declined']),
    reason: z.string().trim().max(200).nullish(),
  }),
  z.object({ action: z.literal('approval'), guildId, alias, approval: z.boolean() }),
])

const STATUS: Record<string, number> = {
  no_guild: 404,
  not_found: 404,
  already_member: 409,
  already_pending: 409,
  not_pending: 409,
  not_allowed: 403,
  forbidden: 403,
}

function newId(): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `req_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req)
  if (!Number.isInteger(gid) || gid <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const list = listJoinRequests(gid, who, Date.now())
  if (list === null) return Response.json({ ok: false, error: 'no_guild' }, { status: 404 })
  return Response.json({ ok: true, ...list, approval: joinApprovalOf(gid) === true })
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

  if (body.action === 'request') {
    const refused = guardWrite({ guildId: body.guildId, alias: body.alias, action: 'join_request' })
    if (refused) {
      return Response.json(
        { ok: false, error: refused.error, detail: refused.detail },
        { status: refused.status },
      )
    }

    const res = requestToJoin(
      {
        id: newId(),
        guildId: body.guildId,
        alias: body.alias,
        inviteId: body.inviteId,
        role: body.role,
      },
      now,
    )
    if (!res.ok) return fail(res.error)
    return Response.json({ ok: true, request: res.request })
  }
  if (body.action === 'decide') {
    const res = decideJoinRequest(
      body.requestId,
      body.alias,
      body.decision,
      body.reason ?? null,
      now,
    )
    return res.ok ? Response.json(res) : fail(res.error)
  }
  const res = setJoinApproval(body.guildId, body.alias, body.approval)
  return res.ok ? Response.json(res) : fail(res.error)
})

/**
 * /api/social/enforcement: enforcement actions and appeals (spec SOC-505). A moderator warns,
 * mutes, suspends or removes content with the expiry stated at the time, the action writes its
 * moderation log row, a suspension blocks writing and never reviewing, and an appeal is decided by
 * a moderator who did not take the action.
 */
import { z } from 'zod'
import {
  applyEnforcement,
  decideAppeal,
  liftAction,
  openAppeal,
  openAppeals,
  statusFor,
} from '@learning-hub/db/repos/enforcement'
import { ENFORCEMENT_KINDS } from '@learning-hub/core/moderation'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = { public: false, scope: 'actor', capability: 'channel.moderate' } as const

const alias = z.string().trim().min(1).max(60)
const guildId = z.number().int().positive()

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('apply'),
    guildId,
    alias,
    target: alias,
    kind: z.enum(ENFORCEMENT_KINDS),
    reason: z.string().trim().min(1).max(300),
    expiresAt: z.number().int().positive().nullish(),
  }),
  z.object({
    action: z.literal('appeal'),
    guildId,
    alias,
    actionId: z.string().min(1).max(64),
    body: z.string().trim().min(1).max(1000),
  }),
  z.object({
    action: z.literal('decide'),
    guildId,
    alias,
    actionId: z.string().min(1).max(64),
    decision: z.enum(['upheld', 'overturned']),
  }),
  z.object({
    action: z.literal('lift'),
    guildId,
    alias,
    actionId: z.string().min(1).max(64),
  }),
])

const STATUS: Record<string, number> = {
  not_found: 404,
  not_moderator: 403,
  self_review: 403,
  irreversible: 409,
  bad_kind: 400,
  reason_required: 400,
  expiry_required: 400,
  expiry_too_long: 400,
  expiry_in_past: 400,
  not_appealed: 409,
  appeal_window_closed: 409,
  already_appealed: 409,
}

function newId(prefix: string): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const gid = Number(url.searchParams.get('guildId'))
  const who = await callerAlias(req, 'channel.moderate')
  if (!Number.isInteger(gid) || gid <= 0 || !who) {
    return Response.json({ ok: false, error: 'pass guildId and alias' }, { status: 400 })
  }
  const now = Date.now()
  const status = statusFor(gid, who, now)
  return Response.json({
    ok: true,
    mine: status.actions,
    canWrite: status.canWrite,
    appeals: openAppeals(gid, who, now),
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req, 'channel.moderate'), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: { code: string }) =>
    Response.json(
      { ok: false, error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )

  if (body.action === 'apply') {
    const res = applyEnforcement(
      {
        id: newId('en'),
        guildId: body.guildId,
        target: body.target,
        kind: body.kind,
        reason: body.reason,
        appliedBy: body.alias,
        expiresAt: body.expiresAt ?? null,
        logId: newId('ml'),
      },
      now,
    )
    return res.ok ? Response.json({ ok: true, action: res.action }) : fail(res.error)
  }
  if (body.action === 'appeal') {
    const res = openAppeal(
      { id: body.actionId, guildId: body.guildId, target: body.alias, body: body.body },
      now,
    )
    return res.ok ? Response.json({ ok: true }) : fail(res.error)
  }
  if (body.action === 'decide') {
    const res = decideAppeal(
      { id: body.actionId, guildId: body.guildId, decider: body.alias, decision: body.decision },
      now,
    )
    return res.ok ? Response.json({ ok: true, action: res.action }) : fail(res.error)
  }
  const res = liftAction(
    { id: body.actionId, guildId: body.guildId, actor: body.alias, logId: newId('ml') },
    now,
  )
  return res.ok ? Response.json({ ok: true, action: res.action }) : fail(res.error)
})

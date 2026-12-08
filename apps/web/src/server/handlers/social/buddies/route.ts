/**
 * /api/social/buddies: study buddy pairing, the four visibility switches, and peer checks
 * (spec SOC-1001, 1002, 1004). Rules live in @learning-hub/core/buddies, storage in the
 * study-buddies repo. A buddy is named by alias only and never sees card text, grades or notes.
 */
import { z } from 'zod'
import {
  acceptBuddy,
  endBuddy,
  getShareSettings,
  inviteBuddy,
  listBuddyChecks,
  listBuddyPairings,
  replyBuddyCheck,
  sendBuddyCheck,
  setShareSettings,
} from '@learning-hub/db/repos/study-buddies'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)
const id = z.string().min(1).max(64)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('invite'),
    alias,
    buddy: alias,
    courseId: z.string().min(1).max(64),
  }),
  z.object({ action: z.literal('accept'), alias, pairingId: id }),
  z.object({ action: z.literal('end'), alias, pairingId: id }),
  z.object({
    action: z.literal('share'),
    alias,
    pairingId: id,
    courseName: z.boolean(),
    daysStudiedThisWeek: z.boolean(),
    itemsDoneThisWeek: z.boolean(),
    streak: z.boolean(),
  }),
  z.object({ action: z.literal('check'), alias, pairingId: id, text: z.string().max(4000) }),
  z.object({
    action: z.literal('reply'),
    alias,
    checkId: id,
    verdict: z.string().max(32),
    comment: z.string().max(2000),
  }),
])

function newId(prefix: string): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

/** GET ?alias= lists pairings. Add &pairingId= for that pairing's switches and checks. */
export const GET = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const who = await callerAlias(req)
  const pairingId = url.searchParams.get('pairingId')
  if (!pairingId) return Response.json({ ok: true, pairings: listBuddyPairings(who) })
  const checks = listBuddyChecks(pairingId, who)
  if (checks === null) return Response.json({ ok: false, error: 'not found' }, { status: 404 })
  return Response.json({ ok: true, share: getShareSettings(pairingId, who), checks })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()
  const fail = (error: unknown, status = 400) =>
    Response.json(
      {
        ok: false,
        error: typeof error === 'string' ? error : ((error as { code?: string }).code ?? 'failed'),
        detail: error,
      },
      { status },
    )

  if (body.action === 'invite') {
    const res = inviteBuddy({
      id: newId('bud'),
      courseId: body.courseId,
      inviter: body.alias,
      invitee: body.buddy,
      now,
    })
    return res.ok ? Response.json({ ok: true, pairingId: res.pairing.id }) : fail(res.error, 409)
  }
  if (body.action === 'accept') {
    const res = acceptBuddy(body.pairingId, body.alias, now)
    return res.ok ? Response.json({ ok: true }) : fail(res.error, 409)
  }
  if (body.action === 'end') {
    return endBuddy(body.pairingId, body.alias)
      ? Response.json({ ok: true })
      : fail('not found', 404)
  }
  if (body.action === 'share') {
    const { courseName, daysStudiedThisWeek, itemsDoneThisWeek, streak } = body
    const ok = setShareSettings(body.pairingId, body.alias, {
      courseName,
      daysStudiedThisWeek,
      itemsDoneThisWeek,
      streak,
    })
    return ok ? Response.json({ ok: true }) : fail('not found', 404)
  }
  if (body.action === 'check') {
    const res = sendBuddyCheck({
      id: newId('chk'),
      pairingId: body.pairingId,
      sender: body.alias,
      text: body.text,
      now,
    })
    // A blocked text is refused with the reason to the sender only.
    return res.ok ? Response.json({ ok: true, checkId: res.check.id }) : fail(res.error, 422)
  }
  const res = replyBuddyCheck({
    id: body.checkId,
    by: body.alias,
    verdict: body.verdict,
    comment: body.comment,
    now,
  })
  return res.ok ? Response.json({ ok: true }) : fail(res.error, 422)
})

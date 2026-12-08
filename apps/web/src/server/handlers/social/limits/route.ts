/**
 * /api/social/limits: what one account has used this hour and what a moderator can lift (spec
 * SOC-503). A refusal elsewhere names the limit, the window and the reset time; this route states
 * the same numbers before a person hits them. Reading, reviews and study activity never count.
 */
import { z } from 'zod'
import { countersFor, liftLimit } from '@learning-hub/db/repos/social-limits'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = { public: false, scope: 'actor' } as const

const alias = z.string().trim().min(1).max(60)

const bodySchema = z.object({
  action: z.literal('lift'),
  guildId: z.number().int().positive(),
  alias,
  target: alias,
  reason: z.string().trim().min(1).max(300),
})

const STATUS: Record<string, number> = {
  not_moderator: 403,
  lift_reason_required: 400,
  not_found: 404,
}

function newId(prefix: string): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const who = await callerAlias(req)
  const now = Date.now()
  const counters = countersFor(who, null, now)
  return Response.json({
    ok: true,
    counters,
    liftedUntil: counters[0]?.liftedUntil ?? null,
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req), bodySchema)
  await bindCaller(req, body)
  const res = liftLimit(
    {
      id: newId('lift'),
      guildId: body.guildId,
      target: body.target,
      reason: body.reason,
      grantedBy: body.alias,
      logId: newId('ml'),
    },
    Date.now(),
  )
  return res.ok
    ? Response.json({ ok: true, until: res.until })
    : Response.json(
        { ok: false, error: res.error.code, detail: res.error },
        { status: STATUS[res.error.code] ?? 400 },
      )
})

/**
 * /api/social/safeguarding: a tutor's checks, a report filed from a session, and a guardian link
 * (spec SOC-1501 to 1506). Age is not verified here and the app says so. A report never names its
 * reporter to the other side, and the session only ever shows that a report exists.
 */
import { z } from 'zod'
import {
  createGuardianLink,
  fileSafeguardingReport,
  listGuardianLinksFor,
  listReportsBy,
  resolveSafeguardingReport,
  revokeGuardianLink,
  saveTutorCheck,
  tutorStandingOf,
} from '@learning-hub/db/repos/safeguarding'
import { mayMatchWithMinor, TUTOR_CHECKS } from '@learning-hub/core/safeguarding'
import { readJson, withRoute } from '@/lib/api'
import { bindCaller, withSessionAlias, callerAlias } from '@/server/social/identity'

export const access = { public: false, scope: 'actor', capability: 'channel.moderate' } as const

const alias = z.string().trim().min(1).max(60)

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('check'),
    alias,
    check: z.enum(TUTOR_CHECKS),
    expiresAt: z.number().int().positive().nullish(),
  }),
  z.object({
    action: z.literal('report'),
    alias,
    sessionId: z.string().trim().min(1).max(64),
    other: alias,
    includeText: z.boolean().default(false),
  }),
  z.object({ action: z.literal('link'), alias }),
  z.object({ action: z.literal('revoke'), alias, linkId: z.string().min(1).max(64) }),
  z.object({ action: z.literal('resolve'), alias, reportId: z.string().min(1).max(64) }),
])

function newId(prefix: string): string {
  const b = new Uint8Array(9)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export const GET = withRoute(async (req: Request) => {
  const who = await callerAlias(req, 'channel.moderate')
  const standing = tutorStandingOf(who, false)
  const now = Date.now()
  return Response.json({
    ok: true,
    checks: standing.checks,
    canMatchMinors: mayMatchWithMinor(standing, now, new Set(), who).ok,
    links: listGuardianLinksFor(who),
    filed: listReportsBy(who),
  })
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(await withSessionAlias(req, 'channel.moderate'), bodySchema)
  await bindCaller(req, body)
  const now = Date.now()

  if (body.action === 'check') {
    const res = saveTutorCheck(body.alias, body.check, now, body.expiresAt ?? null)
    return res.ok ? Response.json(res) : Response.json(res, { status: 400 })
  }
  if (body.action === 'report') {
    const res = fileSafeguardingReport(
      {
        id: newId('sg'),
        sessionId: body.sessionId,
        reporter: body.alias,
        accounts: [body.other],
        includeText: body.includeText,
      },
      [],
      [],
      now,
    )
    return Response.json({ ok: true, reportId: res.report.sessionId, reviewer: res.reviewer })
  }
  if (body.action === 'link') {
    const id = newId('gl')
    createGuardianLink(id, body.alias, now)
    return Response.json({ ok: true, linkId: id })
  }
  if (body.action === 'revoke') {
    return revokeGuardianLink(body.linkId, body.alias, now)
      ? Response.json({ ok: true })
      : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  }
  return resolveSafeguardingReport(body.reportId, 'actioned', now)
    ? Response.json({ ok: true })
    : Response.json({ ok: false, error: 'not_found' }, { status: 404 })
})

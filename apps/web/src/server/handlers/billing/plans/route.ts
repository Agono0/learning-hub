/**
 * /api/billing/plans — the plan, what each metered limit means, and the ask-an-owner path
 * (unit C5, spec 15.36 PLC-001..003, 15.109 QCT-001, 15.111 PSL-001).
 *
 * GET answers the plan section of /settings/billing: the entitlement set the app enforces, one row per
 * meter with the number it has reached and the one sentence that says what counts toward it
 * (`usage/start-line`, QCT-001 rule 5), the content-size unit and the sentence a person sees at the cap
 * (`plans/size-limit`, PSL-001), and the plan-change asks this viewer may see.
 *
 * POST carries the two-key plan change, and both keys go through the one implementation that already
 * owns the rules: `planRequestsRepo` (core `billing/plan-requests`). `billing/plan-change-request`
 * delegates to that module rather than keeping a second set of rules, so the screen, the route and the
 * store cannot disagree about who may ask, what an ask must say, or when it lapses.
 */
import { z } from 'zod'
import { getLimit, PLAN_IDS } from '@learning-hub/core/plans'
import { METERS, windowFor } from '@learning-hub/core/usage'
import {
  API_COUNTING_LINES,
  metersWithoutStartLine,
  startLineFor,
} from '@learning-hub/core/usage/start-line'
import {
  IMAGE_ALLOWANCE_CHARS,
  INDICATOR_FROM,
  SIZE_UNIT,
  sizeRefusalMessage,
} from '@learning-hub/core/plans/size-limit'
import { planRequestsRepo, readMeter, resolveWorkspaceEntitlements } from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

function validTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** The content-size cap a deployment states, in characters. Absent means the plan states none. */
function contentCapCharacters(): number | null {
  const raw = process.env.LH_CONTENT_CAP_CHARACTERS
  if (raw === undefined || raw.trim() === '') return null
  const value = Number(raw)
  return Number.isInteger(value) && value > 0 ? value : null
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId, tz, locale } = readQuery(
    req,
    z.object({
      workspaceId: idPart,
      tz: z.string().trim().min(1).max(64).optional(),
      locale: z.enum(['en', 'ar']).optional(),
    }),
  )
  requirePrincipal(req, { workspaceId })
  const zone = tz ?? 'UTC'
  if (!validTimeZone(zone)) {
    throw new ApiError(400, `invalid timezone "${zone}"; pass an IANA name such as Africa/Cairo`)
  }
  const now = new Date().toISOString()
  const resolved = resolveWorkspaceEntitlements(now)
  const limits = resolved.set.limits as Record<string, number | null>

  const meters = METERS.map((spec) => {
    const window = windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, zone, now)
    const stored = readMeter({ limitKey: spec.limitKey, windowStart: window.start })
    const cap = limits[spec.limitKey] ?? null
    const used = stored ? stored.value : null
    const limit = getLimit(spec.limitKey)
    return {
      limitKey: spec.limitKey,
      unit: spec.unit,
      countingRule: spec.countingRule,
      windowStart: window.start,
      cap,
      used,
      /** A meter with no reading says so rather than showing a confident zero (USE-001 rule 5). */
      measured: used !== null,
      remaining: cap !== null && used !== null ? Math.max(0, cap - used) : null,
      atCap: cap !== null && used !== null ? used >= cap : false,
      /** QCT-001 rule 5: the one sentence that says when this limit starts counting. */
      startLine: startLineFor(spec.limitKey),
      limitNote: limit?.note ?? null,
    }
  })

  const cap = contentCapCharacters()
  const language = locale ?? 'en'

  return Response.json(
    {
      ok: true,
      workspaceId,
      now,
      timeZone: zone,
      plan: {
        plan: resolved.set.plan,
        source: resolved.source,
        resolvedAt: resolved.inputs.resolvedAt,
        warnings: resolved.set.warnings,
      },
      meters,
      /** A meter with no start line is a gap in the help text, and the screen says so. */
      metersWithoutStartLine: metersWithoutStartLine(),
      apiCountingLines: API_COUNTING_LINES,
      sizeLimit: {
        unit: SIZE_UNIT,
        imageAllowanceChars: IMAGE_ALLOWANCE_CHARS,
        indicatorFrom: INDICATOR_FROM,
        capCharacters: cap,
        /** The sentence the write path shows at the cap, in the reader's locale (PSL-001 rule 3). */
        refusalAtCap: cap === null ? null : sizeRefusalMessage(cap, cap, language),
      },
      plans: PLAN_IDS,
      canDecide: planRequestsRepo.canDecide(workspaceId, principal.actorId),
      requests: planRequestsRepo.listPlanRequests({ workspaceId, viewerId: principal.actorId }),
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(
    req,
    z.discriminatedUnion('action', [
      z.object({
        action: z.literal('ask'),
        workspaceId: idPart,
        limitKey: z.string().trim().min(1).max(100),
        reason: z.string().max(2000),
        planTo: z.string().trim().min(1).max(50),
      }),
      z.object({
        action: z.literal('decide'),
        workspaceId: idPart,
        requestId: idPart,
        outcome: z.enum(['approve', 'decline']),
        note: z.string().max(2000).optional(),
      }),
    ]),
  )

  if (body.action === 'ask') {
    // PLC-001 rule 1: any active member may ask, which is the whole point of the two-key path.
    requirePrincipal(req, { workspaceId: body.workspaceId, allowMember: true })
    const { request, created } = planRequestsRepo.askForPlanChange({
      workspaceId: body.workspaceId,
      memberId: principal.actorId,
      limitKey: body.limitKey,
      reason: body.reason,
      planTo: body.planTo,
    })
    return Response.json(
      { ok: true, action: 'ask', request, created },
      { status: created ? 201 : 200, headers: noStore },
    )
  }

  // PLC-002: the decision needs the capability, and the decider is the session's member.
  requirePrincipal(req, { workspaceId: body.workspaceId, capability: 'billing.manage' })
  const request = planRequestsRepo.decidePlanRequest({
    workspaceId: body.workspaceId,
    requestId: body.requestId,
    deciderId: principal.actorId,
    outcome: body.outcome,
    note: body.note,
  })
  return Response.json({ ok: true, action: 'decide', request }, { headers: noStore })
})

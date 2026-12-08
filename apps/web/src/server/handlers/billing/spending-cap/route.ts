/**
 * The spending cap (SCP-001 to SCP-003, spec 15.51).
 *
 * GET  /api/billing/spending-cap?workspaceId=   the cap, the two thresholds, whether variable
 *                                               charges are paused, and how much has been spent
 * POST { action: 'set', capMinor }              set, raise or lower it; `capMinor: null` removes it
 *
 * Owner-only, and a write needs `confirmed: true`: the core refuses a cap change without a fresh
 * sign-in, and `decideCapChange` is what decides the rest - including that a currency change cannot
 * carry the number over.
 *
 * `spentMinor` is reported as zero with the reason stated, because this tree has no ledger of
 * variable charges yet: `billing/usage-rows.ts` is the module that will price them and it is not
 * wired. A screen that showed a spent figure derived from nothing would be worse than one that says
 * where the figure comes from.
 */
import { z } from 'zod'
import { capView, CAP_THRESHOLDS, pausedByCap } from '@learning-hub/core/billing/spending-cap'
import { readCap, setCap } from '@learning-hub/db/repos/spending-cap'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const idPart = z.string().trim().min(1).max(200)
const dayKey = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
const noStore = { 'cache-control': 'no-store' }

const querySchema = z
  .object({ workspaceId: idPart.optional(), periodStart: dayKey, periodEnd: dayKey })
  .strict()

const bodySchema = z
  .object({
    workspaceId: idPart.optional(),
    action: z.literal('set'),
    capMinor: z.number().int().positive().nullable(),
    periodStart: dayKey,
    periodEnd: dayKey,
    confirmed: z.boolean(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.spending_cap.owner_only')

  const state = readCap(workspaceId, { start: query.periodStart, end: query.periodEnd })
  const spentMinor = 0
  const view = capView({
    cap: state.cap,
    spentMinor,
    periodEndsAt: state.periodEnd,
    hasVariableCharges: true,
  })
  return Response.json(
    {
      workspaceId,
      cap: state.cap,
      stored: state.stored,
      period: { start: state.periodStart, end: state.periodEnd },
      thresholds: CAP_THRESHOLDS,
      toldThisPeriod: state.alerts.toldThisPeriod,
      ceilingTold: state.alerts.ceilingTold,
      spentMinor,
      spendNote: 'no ledger of variable charges exists in this tree yet, so spend reads zero',
      // The panel routes the reader to the work rather than leaving the gap a mystery: the ledger
      // that makes this figure a measurement is #8136, and the sentence above is its headline.
      spendIssue: 'https://github.com/Agono0/learning-hub/issues/8136',
      view,
      pausesVariableCharges: pausedByCap({ generatesVariableCharges: true }, view),
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const { workspaceId, memberId, role } = resolveBillingWorkspace(
    principal,
    body.workspaceId ?? null,
    'billing.manage',
  )
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.spending_cap.owner_only')
  if (!body.confirmed)
    throw new ApiError(422, 'Confirm the change first', undefined, 'billing.spending_cap.unconfirmed')

  const current = readCap(workspaceId, { start: body.periodStart, end: body.periodEnd })
  const saved = setCap({
    workspaceId,
    actorId: memberId,
    actorIsOwner: true,
    reauthenticated: body.confirmed,
    capMinor: body.capMinor,
    // The cap keeps the currency it was set in; a caller cannot silently switch it.
    currency: current.cap.currency || 'USD',
    period: { start: body.periodStart, end: body.periodEnd },
  })
  return Response.json({ action: saved.action, cap: saved.cap }, { headers: noStore })
})

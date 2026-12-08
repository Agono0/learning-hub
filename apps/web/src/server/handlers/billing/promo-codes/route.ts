/**
 * Promo codes (PCM-001 to PCM-003, spec 15.67).
 *
 * GET  /api/billing/promo-codes?workspaceId=            every code, its redemption count and whether
 *                                                       it may still be edited
 * GET  ...?code=&planId=&grossMinor=                    the price a code would give, and the refusal
 *                                                       if it would give none
 * POST { action: 'issue' }                              a code and its terms, with a named issuer
 * POST { action: 'revoke' }                             a code withdrawn with a recorded reason
 * POST { action: 'redeem' }                             a code applied to a price, recorded per
 *                                                       customer
 *
 * Only the owner of the workspace may write, and a write needs `confirmed: true`. The decisions are
 * the core's: this route resolves who is asking, checks the shape of the body, and hands the rest to
 * `repos/promo-codes`, which gives each decision a row and an audit entry in one transaction.
 *
 * The price a redemption stores is the price the core computed from the code's own terms. A caller
 * never supplies a discount, and a code whose terms are incomplete never reaches a customer: it is
 * refused at issue time, where the person who meets the refusal is the owner.
 */
import { z } from 'zod'
import { refusalText, validatePromo, priceWithCode, type PromoOffer } from '@learning-hub/core/billing/promo-code'
import {
  issuePromoCode,
  listPromoCodes,
  redeemPromoCode,
  revokePromoCode,
} from '@learning-hub/db/repos/promo-codes'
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

const offerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('percent'), percent: z.number().int().min(1).max(100) }).strict(),
  z.object({ kind: z.literal('fixed'), amountMinor: z.number().int().positive() }).strict(),
  z.object({ kind: z.literal('free-period'), periods: z.number().int().positive() }).strict(),
])

const querySchema = z
  .object({
    workspaceId: idPart.optional(),
    code: z.string().trim().max(64).optional(),
    planId: idPart.optional(),
    grossMinor: z.coerce.number().int().nonnegative().optional(),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('issue'),
      workspaceId: idPart.optional(),
      code: z.string().trim().min(2).max(64),
      offer: offerSchema,
      eligiblePlans: z.array(idPart).min(1).max(20),
      perCustomerLimit: z.number().int().positive(),
      totalLimit: z.number().int().positive().nullable(),
      expiresOn: dayKey,
      confirmed: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal('revoke'),
      workspaceId: idPart.optional(),
      codeId: idPart,
      reason: z.string().trim().min(1).max(500),
      confirmed: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal('redeem'),
      workspaceId: idPart.optional(),
      code: z.string().trim().min(2).max(64),
      customerId: idPart,
      planId: idPart,
      periodIndex: z.number().int().nonnegative().optional(),
      grossMinor: z.number().int().nonnegative(),
      freeUntil: dayKey.nullable().optional(),
      confirmed: z.boolean(),
    })
    .strict(),
])

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.promo.owner_only')

  const codes = listPromoCodes(workspaceId)

  // The price preview answers with the same rules the redemption runs, so a screen cannot show a
  // discount the write would then refuse.
  if (query.code && query.planId && query.grossMinor !== undefined) {
    const found = codes.find((row) => row.code.code === query.code!.trim().toUpperCase())
    const decided = validatePromo(found?.code ?? null, {
      planId: query.planId,
      now: new Date().toISOString(),
      customerRedemptions: 0,
    })
    if (!decided.ok)
      return Response.json(
        { workspaceId, refusal: decided.refusal, message: refusalText(decided.refusal) },
        { headers: noStore },
      )
    const priced = priceWithCode(query.grossMinor, found!.code)
    return Response.json({ workspaceId, priced }, { headers: noStore })
  }

  return Response.json({ workspaceId, codes }, { headers: noStore })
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
    throw new ApiError(403, 'Not allowed', undefined, 'billing.promo.owner_only')
  if (!body.confirmed)
    throw new ApiError(422, 'Confirm the change first', undefined, 'billing.promo.unconfirmed')

  if (body.action === 'issue') {
    const issued = issuePromoCode({
      workspaceId,
      actorId: memberId,
      code: body.code,
      offer: body.offer as PromoOffer,
      eligiblePlans: body.eligiblePlans,
      perCustomerLimit: body.perCustomerLimit,
      totalLimit: body.totalLimit,
      expiresAt: body.expiresOn,
      issuedBy: memberId,
    })
    return Response.json({ action: 'issue', code: issued }, { status: 201, headers: noStore })
  }

  if (body.action === 'revoke') {
    const revoked = revokePromoCode({
      workspaceId,
      actorId: memberId,
      codeId: body.codeId,
      reason: body.reason,
    })
    return Response.json({ action: 'revoke', code: revoked }, { headers: noStore })
  }

  const redeemed = redeemPromoCode({
    workspaceId,
    actorId: memberId,
    code: body.code,
    customerId: body.customerId,
    planId: body.planId,
    periodIndex: body.periodIndex,
    grossMinor: body.grossMinor,
    freeUntil: body.freeUntil ?? null,
  })
  return Response.json({ action: 'redeem', redemption: redeemed }, { headers: noStore })
})

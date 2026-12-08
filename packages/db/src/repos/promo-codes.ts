/**
 * Promo codes: the rows and the decisions (PCM-001 to PCM-003, spec 15.67, migration 798).
 *
 * The decisions are the core's (`billing/promo-code`): which terms an issuance needs, which failure
 * a code gives, how a price is computed, when a code is frozen, whether a revocation is allowed.
 * This file never re-decides them. It gives each decision a row and an audit entry in the same
 * transaction, so a screen can never show a code the trail does not have.
 *
 * The two facts the core cannot see live here, and both are why redemptions are a table:
 * `canEditCode` freezes a code that has been redeemed, and `validatePromo` compares one customer's
 * own redemptions against the per-customer limit. A counter on the code row would answer the total
 * and neither of those.
 */
import { and, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import {
  canEditCode,
  decideRevoke,
  missingIssueTerms,
  priceWithCode,
  validatePromo,
  type CodeIssue,
  type PromoCode,
  type PromoOffer,
} from '@learning-hub/core/billing/promo-code'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { promoCodes, promoRedemptions } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }

export interface PromoCodeRecord {
  id: string
  code: PromoCode
  /** Redemptions so far, and whether the code is frozen because of them. */
  redemptions: number
  editable: boolean
}

type CodeRow = typeof promoCodes.$inferSelect

function offerOf(row: CodeRow): PromoOffer {
  switch (row.offerKind) {
    case 'percent':
      return { kind: 'percent', percent: row.offerPercent ?? 0 }
    case 'fixed':
      return { kind: 'fixed', amountMinor: row.offerAmountMinor ?? 0 }
    case 'free-period':
      return { kind: 'free-period', periods: row.offerPeriods ?? 0 }
    default:
      // A row this module did not write. Refusing beats inventing an offer that prices at zero.
      throw new ValidationError(`a promo code with offer kind ${row.offerKind} cannot be read`)
  }
}

function toPromoCode(row: CodeRow, redemptions: number): PromoCode {
  return {
    code: row.code,
    offer: offerOf(row),
    eligiblePlans: row.eligiblePlans ?? [],
    expiresAt: row.expiresAt,
    perCustomerLimit: row.perCustomerLimit,
    totalLimit: row.totalLimit,
    redemptions,
    revokedAt: row.revokedAt,
    revokedReason: row.revokedReason,
  }
}

function redemptionCount(db: LearningHubDB, codeId: string): number {
  return db.select().from(promoRedemptions).where(eq(promoRedemptions.codeId, codeId)).all().length
}

function customerRedemptionCount(db: LearningHubDB, codeId: string, customerId: string): number {
  return db
    .select()
    .from(promoRedemptions)
    .where(and(eq(promoRedemptions.codeId, codeId), eq(promoRedemptions.customerId, customerId)))
    .all().length
}

function rowByCode(db: LearningHubDB, workspaceId: string, code: string): CodeRow | null {
  return (
    db
      .select()
      .from(promoCodes)
      .where(and(eq(promoCodes.workspaceId, workspaceId), eq(promoCodes.code, code)))
      .get() ?? null
  )
}

/** Every code in the workspace, with its redemption count and whether it may still be edited. */
export function listPromoCodes(workspaceId: string, opts: Opts = {}): PromoCodeRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(promoCodes)
    .where(eq(promoCodes.workspaceId, workspaceId))
    .all()
    .map((row) => {
      const redemptions = redemptionCount(db, row.id)
      const code = toPromoCode(row, redemptions)
      return { id: row.id, code, redemptions, editable: canEditCode(code) }
    })
}

export interface IssuePromoInput {
  workspaceId: string
  actorId: string
  code: string
  offer: PromoOffer | null
  eligiblePlans: readonly string[]
  perCustomerLimit: number | null
  totalLimit: number | null
  expiresAt: string | null
  /** The person issuing it; null when the caller has no named actor, which is refused. */
  issuedBy: string | null
}

/**
 * Issue a code (PCM-003 rule 1). Every term the module names is required, and a code missing one is
 * refused here rather than at redemption, where the person who meets it is a customer.
 */
export function issuePromoCode(input: IssuePromoInput, opts: Opts = {}): PromoCodeRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const code = input.code.trim().toUpperCase()
  const terms: CodeIssue = {
    code,
    offer: input.offer,
    eligiblePlans: input.eligiblePlans,
    perCustomerLimit: input.perCustomerLimit,
    expiresAt: input.expiresAt,
    issuedBy: input.issuedBy,
  }
  const missing = missingIssueTerms(terms)
  if (missing.length > 0)
    throw new ValidationError(`a code needs its terms before it can be issued: ${missing.join(', ')}`)
  const offer = input.offer as PromoOffer
  if (offer.kind === 'percent' && (offer.percent <= 0 || offer.percent > 100))
    throw new ValidationError('a percentage offer is between 1 and 100')
  if (offer.kind === 'fixed' && offer.amountMinor <= 0)
    throw new ValidationError('a fixed offer is more than nothing')
  if (offer.kind === 'free-period' && offer.periods <= 0)
    throw new ValidationError('a free-period offer covers at least one period')

  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    if (rowByCode(t, input.workspaceId, code))
      throw new ValidationError('this workspace already has a code with that spelling')
    const id = `prc_${randomUUID()}`
    t.insert(promoCodes)
      .values({
        id,
        workspaceId: input.workspaceId,
        code,
        offerKind: offer.kind,
        offerPercent: offer.kind === 'percent' ? offer.percent : null,
        offerAmountMinor: offer.kind === 'fixed' ? offer.amountMinor : null,
        offerPeriods: offer.kind === 'free-period' ? offer.periods : null,
        eligiblePlans: [...input.eligiblePlans],
        perCustomerLimit: input.perCustomerLimit ?? 0,
        totalLimit: input.totalLimit,
        expiresAt: input.expiresAt as string,
        issuedBy: input.issuedBy as string,
        createdAt: now,
      })
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.promo.issued',
      target: id,
      newValue: { code, offer, eligiblePlans: input.eligiblePlans, expiresAt: input.expiresAt },
      at: now,
    })
    const row = rowByCode(t, input.workspaceId, code) as CodeRow
    const promo = toPromoCode(row, 0)
    return { id, code: promo, redemptions: 0, editable: canEditCode(promo) }
  })
}

export interface RevokePromoInput {
  workspaceId: string
  actorId: string
  codeId: string
  reason: string
}

/** Withdraw a code with a recorded reason. A code that was redeemed stays as it is. */
export function revokePromoCode(input: RevokePromoInput, opts: Opts = {}): PromoCodeRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(promoCodes)
      .where(and(eq(promoCodes.workspaceId, input.workspaceId), eq(promoCodes.id, input.codeId)))
      .get()
    if (!row) throw new ValidationError('no such code')
    const redemptions = redemptionCount(t, row.id)
    const decided = decideRevoke(toPromoCode(row, redemptions), input.reason)
    if (!decided.ok) throw new ValidationError(decided.reason ?? 'this code cannot be revoked')
    t.update(promoCodes)
      .set({ revokedAt: now, revokedReason: input.reason.trim() })
      .where(eq(promoCodes.id, row.id))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.promo.revoked',
      target: row.id,
      oldValue: { revokedAt: row.revokedAt },
      newValue: { revokedAt: now, reason: input.reason.trim() },
      at: now,
    })
    const after = toPromoCode(
      t.select().from(promoCodes).where(eq(promoCodes.id, row.id)).get() as CodeRow,
      redemptions,
    )
    return { id: row.id, code: after, redemptions, editable: canEditCode(after) }
  })
}

export interface RedeemPromoInput {
  workspaceId: string
  actorId: string
  code: string
  customerId: string
  planId: string
  periodIndex?: number
  grossMinor: number
  /** The day a free-period run ends, when the caller knows it; the row stores the day, not a count. */
  freeUntil?: string | null
}

/**
 * Redeem a code against a price. The validation is the core's, run against the counts this file can
 * see, and the price is computed by the core: a caller never supplies its own discount.
 */
export function redeemPromoCode(
  input: RedeemPromoInput,
  opts: Opts = {},
): {
  redemptionId: string
  grossMinor: number
  discountMinor: number
  netMinor: number
  freeUntil: string | null
} {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const code = input.code.trim().toUpperCase()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = rowByCode(t, input.workspaceId, code)
    const redemptions = row ? redemptionCount(t, row.id) : 0
    const promo = row ? toPromoCode(row, redemptions) : null
    const customerRedemptions = row ? customerRedemptionCount(t, row.id, input.customerId) : 0
    const decided = validatePromo(promo, {
      planId: input.planId,
      now,
      customerRedemptions,
    })
    if (!decided.ok) throw new ValidationError(decided.message)
    const priced = priceWithCode(input.grossMinor, promo as PromoCode, input.periodIndex ?? 0)
    const freeUntil =
      (promo as PromoCode).offer.kind === 'free-period' ? (input.freeUntil ?? null) : null
    if ((promo as PromoCode).offer.kind === 'free-period' && freeUntil === null)
      throw new ValidationError('a free-period redemption records the day the free run ends')
    const id = `prr_${randomUUID()}`
    t.insert(promoRedemptions)
      .values({
        id,
        workspaceId: input.workspaceId,
        codeId: (row as CodeRow).id,
        code,
        customerId: input.customerId,
        planId: input.planId,
        periodIndex: input.periodIndex ?? 0,
        grossMinor: priced.grossMinor,
        discountMinor: priced.discountMinor,
        netMinor: priced.netMinor,
        freeUntil,
        redeemedAt: now,
      })
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.promo.redeemed',
      target: id,
      newValue: {
        code,
        customerId: input.customerId,
        planId: input.planId,
        discountMinor: priced.discountMinor,
        netMinor: priced.netMinor,
      },
      at: now,
    })
    return {
      redemptionId: id,
      grossMinor: priced.grossMinor,
      discountMinor: priced.discountMinor,
      netMinor: priced.netMinor,
      freeUntil,
    }
  })
}

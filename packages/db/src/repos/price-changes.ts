/**
 * Price change announcements: the rows, and what the rules make of them (PCN-001 and PCN-002, spec
 * 15.99, migration 802).
 *
 * The rules are the core's (`billing/price-change`): a rise applies only after the stated notice and
 * never reprices the current period, a drop applies at the next renewal, a new subscription pays the
 * new price from the announcement, and the upcoming-price line shows while the change has not been
 * charged. This file never re-decides them. It gives an announcement a row and an audit entry in one
 * transaction, and it computes the two facts the row does not store.
 *
 * What is computed rather than stored, and why:
 *
 * - **The effective instant** is the announcement instant plus the notice days the row states. Storing
 *   it would be a second answer that drifts the moment either one moves.
 * - **The first affected renewal** is the subscription's next renewal at or after that instant, read
 *   when it is asked. A renewal that happens moves it, so a stored copy is wrong the next day.
 *
 * This table is not a price book and nothing here reads a price out of it (PLN-005). The announcement
 * carries the two amounts the change compares, which is the whole of what the module needs.
 *
 * `priceForCharge` has no renewal writer to serve: nothing in this tree charges a renewal. Its readers
 * are the panel's cost-on-a-date line, which asks what a renewal on the next renewal date would pay,
 * and that future writer.
 */
import { and, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import {
  PRICE_NOTICE_DAYS,
  effectiveFrom,
  firstAffectedRenewal,
  isRise,
  missingNoticeFields,
  priceForCharge,
  showUpcomingPriceLine,
  type PriceChange,
} from '@learning-hub/core/billing/price-change'
import { renewsOn, type SubscriptionPeriod } from '@learning-hub/core/billing/subscription-row'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { invoices, priceChangeAnnouncements } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'
import { getWorkspaceSubscription } from './subscriptions'

type Opts = { db?: LearningHubDB; now?: string }
type Row = typeof priceChangeAnnouncements.$inferSelect

export interface PriceChangeView {
  id: string
  plan: string
  oldMinor: number
  newMinor: number
  currency: string
  rise: boolean
  announcedAt: string
  noticeDays: number
  /** The announcement instant plus the notice days, computed by the module. */
  effectiveFrom: string
  /** The subscription's next renewal at or after that instant, or null when it renews no more. */
  firstAffectedRenewal: string | null
  /** PCN-002: whether the billing screen shows the upcoming-price line for this change. */
  upcomingLine: boolean
  /** What a renewal on the next renewal date would pay. `priceForCharge`'s reader here. */
  chargeOnNextRenewalMinor: number | null
  /** The notice fields the announcement does not carry, so the screen can say which. */
  missingNoticeFields: string[]
}

/** Renewal instants from the subscription's next one, `count` of them, one period apart. */
function upcomingRenewals(
  next: string,
  period: SubscriptionPeriod,
  count: number,
): string[] {
  const out: string[] = []
  const start = new Date(next)
  for (let i = 0; i < count; i += 1) {
    const at = new Date(start)
    if (period === 'annual') at.setUTCFullYear(at.getUTCFullYear() + i)
    else at.setUTCMonth(at.getUTCMonth() + i)
    out.push(at.toISOString())
  }
  return out
}

/**
 * Whether a renewal has already charged the new price.
 *
 * There is no renewal writer to ask, so the only evidence in this tree is an invoice: a row issued at
 * or after the first affected renewal whose total is the new amount. That reads invoices, never the
 * announcements, so it cannot make this table into a place a price is looked up.
 */
function chargedAtNewPrice(
  workspaceId: string,
  change: PriceChange,
  firstAffected: string | null,
  db: LearningHubDB,
): boolean {
  if (!firstAffected) return false
  return db
    .select()
    .from(invoices)
    .where(eq(invoices.workspaceId, workspaceId))
    .all()
    .some(
      (invoice) => invoice.issuedAt >= firstAffected && invoice.totalMinor === change.newMinor,
    )
}

function toView(row: Row, workspaceId: string, now: string, db: LearningHubDB): PriceChangeView {
  const change: PriceChange = {
    announcedAt: row.announcedAt,
    oldMinor: row.oldMinor,
    newMinor: row.newMinor,
  }
  const subscription = getWorkspaceSubscription(workspaceId, db)
  const next = subscription ? renewsOn(subscription) : null
  const renewals = next
    ? upcomingRenewals(next, subscription?.billingPeriod ?? 'monthly', 24)
    : []
  const firstAffected = firstAffectedRenewal(change, renewals, row.noticeDays)
  const cancellationEffectiveAt =
    subscription && (subscription.cancelAtPeriodEnd || subscription.state === 'cancelled')
      ? subscription.periodEnd
      : null
  return {
    id: row.id,
    plan: row.plan,
    oldMinor: row.oldMinor,
    newMinor: row.newMinor,
    currency: row.currency,
    rise: isRise(change),
    announcedAt: row.announcedAt,
    noticeDays: row.noticeDays,
    effectiveFrom: effectiveFrom(change, row.noticeDays),
    firstAffectedRenewal: firstAffected,
    upcomingLine: showUpcomingPriceLine({
      isBillingContact: true,
      now,
      change,
      firstAffected,
      chargedAtNewPrice: chargedAtNewPrice(workspaceId, change, firstAffected, db),
      cancellationEffectiveAt,
    }),
    chargeOnNextRenewalMinor: next
      ? priceForCharge(change, { at: next, kind: 'renewal' }, row.noticeDays)
      : null,
    missingNoticeFields: missingNoticeFields({
      plan: row.plan,
      oldMinor: row.oldMinor,
      newMinor: row.newMinor,
      currency: row.currency,
      effectiveAt: effectiveFrom(change, row.noticeDays),
      cancelUrl: row.cancelUrl ?? '',
    }),
  }
}

/** Every announcement in the workspace, newest first. */
export function listPriceChanges(
  workspaceId: string,
  opts: Opts = {},
): PriceChangeView[] {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db
    .select()
    .from(priceChangeAnnouncements)
    .where(eq(priceChangeAnnouncements.workspaceId, workspaceId))
    .all()
    .map((row) => toView(row, workspaceId, now, db))
    .sort((a, b) => (a.announcedAt < b.announcedAt ? 1 : -1))
}

export interface RecordPriceChangeInput {
  workspaceId: string
  actorId: string
  plan: string
  oldMinor: number
  newMinor: number
  currency: string
  announcedAt: string
  noticeDays: number
  cancelUrl: string | null
}

/**
 * Record an announcement.
 *
 * The six fields a notice has to carry are checked with the module's own `missingNoticeFields`, and a
 * change that leaves one out is refused with the list rather than stored half-stated - the notice is
 * the record of what a subscriber was told, so a missing cancel URL is a notice that cannot be sent.
 */
export function recordPriceChange(input: RecordPriceChangeInput, opts: Opts = {}): { id: string } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const noticeDays = input.noticeDays > 0 ? input.noticeDays : PRICE_NOTICE_DAYS
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const change: PriceChange = {
      announcedAt: input.announcedAt,
      oldMinor: input.oldMinor,
      newMinor: input.newMinor,
    }
    const missing = missingNoticeFields({
      plan: input.plan,
      oldMinor: input.oldMinor,
      newMinor: input.newMinor,
      currency: input.currency,
      effectiveAt: effectiveFrom(change, noticeDays),
      cancelUrl: input.cancelUrl ?? '',
    })
    if (missing.length > 0) {
      throw new ValidationError(`the notice is missing ${missing.join(', ')}`)
    }
    if (input.oldMinor === input.newMinor) {
      throw new ValidationError('a price change has to change the price')
    }
    const id = `pcn_${randomUUID()}`
    t.insert(priceChangeAnnouncements)
      .values({
        id,
        workspaceId: input.workspaceId,
        plan: input.plan.trim(),
        oldMinor: input.oldMinor,
        newMinor: input.newMinor,
        currency: input.currency.trim().toUpperCase(),
        announcedAt: input.announcedAt,
        noticeDays,
        cancelUrl: input.cancelUrl,
        announcedBy: input.actorId,
        createdAt: now,
      })
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.price-change.announced',
      target: id,
      newValue: {
        plan: input.plan.trim(),
        oldMinor: input.oldMinor,
        newMinor: input.newMinor,
        currency: input.currency.trim().toUpperCase(),
        effectiveFrom: effectiveFrom(change, noticeDays),
        noticeDays,
      },
      at: now,
    })
    return { id }
  })
}

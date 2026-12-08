/** Split from schema.ts — // ─── Offline exam packs (spec 24/07 ARE-086 to ARE-090) ───────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

/**
 * Promo codes and the redemptions that freeze them (PCM-001 to PCM-003, spec 15.67, migration 798).
 *
 * The columns are the terms `missingIssueTerms` names - offer, eligible plans, per-customer limit,
 * expiry, named issuer - plus the total limit the module also reads. A code missing any of them is
 * refused at issue time rather than at redemption, which is the module telling this schema what it
 * needs: a code whose terms are incomplete is a code that fails in front of a customer.
 *
 * Redemptions are their own rows and not an audit fact, because `canEditCode` is a business rule
 * ("a code with a redemption is frozen: no edit, re-open or delete") and a rule that reads the audit
 * log to decide what a user may do breaks when the log is pruned, exported or paged. The audit log
 * records what happened; this table is what the code needs in order to decide.
 *
 * Two details that are load-bearing:
 *
 * - A redemption is keyed on the customer, not just counted. `validatePromo` compares the customer's
 *   own redemptions against `perCustomerLimit`, so a bare counter cannot answer it.
 * - A free-period offer records the day it runs out (`free_until`), not the number of periods. A
 *   duration recomputed at read time drifts the moment the plan underneath changes.
 */
export const promoCodes = table(
  'promo_codes',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    /** Stored as issued: codes are compared as typed, and the surface upper-cases before it writes. */
    code: text('code').notNull(),
    offerKind: text('offer_kind').notNull(),
    /** One of the three is set, by `offer_kind`; the others stay null rather than defaulting to zero. */
    offerPercent: integer('offer_percent'),
    offerAmountMinor: integer('offer_amount_minor'),
    offerPeriods: integer('offer_periods'),
    eligiblePlans: text('eligible_plans', { mode: 'json' }).$type<string[]>().notNull(),
    perCustomerLimit: integer('per_customer_limit').notNull(),
    /** Null means no ceiling on the code as a whole. */
    totalLimit: integer('total_limit'),
    expiresAt: text('expires_at').notNull(),
    /** The person who issued it, named at issue time (PCM-003 rule 1). */
    issuedBy: text('issued_by').notNull(),
    revokedAt: text('revoked_at'),
    revokedReason: text('revoked_reason'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    // One code per workspace: the same string in two workspaces is two codes, which is what a
    // per-workspace offer means.
    uniqueIndex('promo_codes_workspace_code_idx').on(t.workspaceId, t.code),
  ],
)

/** One redemption. Frozen once written: a code's use is a fact, not a setting. */
export const promoRedemptions = table(
  'promo_redemptions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    codeId: text('code_id').notNull(),
    /** The code as it was at redemption, so a revoked code still reads in its own history. */
    code: text('code').notNull(),
    /** Who redeemed it. `perCustomerLimit` is compared against this, so it is never a counter. */
    customerId: text('customer_id').notNull(),
    planId: text('plan_id').notNull(),
    /** Which period of the subscription the code priced, so a free-period offer knows where it is. */
    periodIndex: integer('period_index').notNull().default(0),
    grossMinor: integer('gross_minor').notNull(),
    discountMinor: integer('discount_minor').notNull(),
    netMinor: integer('net_minor').notNull(),
    /** For a free-period offer: the day the free run ends. Null for the other two kinds. */
    freeUntil: text('free_until'),
    redeemedAt: text('redeemed_at').notNull(),
  },
  (t) => [
    index('promo_redemptions_code_customer_idx').on(t.codeId, t.customerId),
    index('promo_redemptions_workspace_idx').on(t.workspaceId, t.redeemedAt),
  ],
)

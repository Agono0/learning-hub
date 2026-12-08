import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

/**
 * A workspace's spending cap and the alerts it has already sent this period (SCP-001 to SCP-003,
 * spec 15.51, migration 799).
 *
 * The cap is its own row and not a column on the subscription, because it covers variable charges
 * only and never the plan's renewal: it governs a different set of charges than the subscription
 * does, and a column beside the plan would read as if it capped the plan.
 *
 * `told_thresholds` and `ceiling_told` are per period, and the period is stored beside them so the
 * state invalidates itself: a row from last period reads as "nothing told yet" without a write on
 * the read path. A warning recomputed from the spend total would re-fire on every read, and one
 * derived from "the spend was under 50% when we last looked" drifts with the total.
 *
 * Nothing here stores "paused". `pausedByCap` derives the pause from spend against the cap, so
 * raising the cap lifts it without a second write and there is no flag that can disagree with the
 * numbers.
 *
 * `currency` is the currency the cap was set in, and `decideCapChange` refuses to carry the number
 * over a currency change: a cap in one currency measured against spend in another is a comparison
 * that means nothing.
 */
export const spendingCaps = table(
  'spending_caps',
  {
    workspaceId: text('workspace_id').primaryKey(),
    /** Null when no cap is set. Minor units, in `currency`. */
    capMinor: integer('cap_minor'),
    currency: text('currency').notNull(),
    /** The billing period the alert state below belongs to. */
    periodStart: text('period_start').notNull(),
    periodEnd: text('period_end').notNull(),
    /** Thresholds already told this period, as fractions: 0.5 and 0.9 are the product's, not tunable. */
    toldThresholds: text('told_thresholds', { mode: 'json' }).$type<number[]>().notNull(),
    /** Whether the ceiling message has been sent this period; it is its own message. */
    ceilingTold: integer('ceiling_told', { mode: 'boolean' }).notNull().default(false),
    updatedAt: text('updated_at').notNull(),
    updatedBy: text('updated_by').notNull(),
  },
  (t) => [index('spending_caps_period_idx').on(t.periodStart)],
)

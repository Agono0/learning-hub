/** Split from schema.ts — // ─── The workspace subscription row (SUB-1, spec 15.61 to 15.63, 15.76, 15.93) ────────────── */

import { sqliteTable as table, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

// ─── The workspace subscription row (SUB-1, spec 15.61 to 15.63, 15.76, 15.93) ──────────────

/**
 * The workspace's subscription: the one row that says whether we charge again and when.
 *
 * Before this table the tree held entitlements only (a plan id, its grants and its restrictions), so
 * a period end had no home and eight billing modules could not be wired: cancellation had nothing to
 * end "at the period's end", the pause pair had no resume date, the trial and renewal reminders had
 * no end and no renewal date, and the period switch had no current period to leave. This row is that
 * single source: `packages/core/src/billing/subscription-row.ts` turns it into each module's own
 * input, and nothing else may answer "will we charge you again, and when".
 *
 * Deliberately absent (PLN-005): a price, a discount, a spend meter, a provider reference and a
 * dispute path. The row carries the period, not the money, which is why `billing-period.ts` still
 * has no price to quote and its caller says so instead of inventing one.
 *
 * Device-local by design (sync.ts SKIP_TABLES), like `workspace_entitlements`: hosted billing state
 * is mirrored per device, and merging two devices' rows could let a stale copy restore a renewal the
 * owner cancelled.
 */
export const workspaceSubscriptions = table(
  'workspace_subscriptions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The local app has one workspace; the column exists so hosted rows join later. */
    workspaceId: text('workspace_id').notNull().default('local'),
    planId: text('plan_id').notNull(),
    /** `trialing`, `active`, `paused`, `cancelled` or `ended` (SUB-1's own states). */
    state: text('state').notNull().default('active'),
    /** `monthly` or `annual`: the period the pause and the switch count in. */
    billingPeriod: text('billing_period').notNull().default('monthly'),
    /** The first instant of the paid period. */
    periodStart: text('period_start').notNull(),
    /** The instant the paid terms end: what a cancellation ends at (CNL-001). */
    periodEnd: text('period_end').notNull(),
    /** The date the provider charges again; null once renewal has stopped (RNM-001). */
    renewalAt: text('renewal_at'),
    /** The trial's own window, so the two trial mails have an end to count back from (TRI-003). */
    trialStartedAt: text('trial_started_at'),
    trialEndsAt: text('trial_ends_at'),
    /** Which trial mails went out, so a trial gets two and no more. */
    trialRemindersSent: text('trial_reminders_sent', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    /** Renewal stopped, the period still runs (CNL-001 rule 2). */
    cancelAtPeriodEnd: integer('cancel_at_period_end', { mode: 'boolean' })
      .notNull()
      .default(false),
    cancelledAt: text('cancelled_at'),
    /**
     * The optional reason choice from `cancellation-reason.ts`. No free text is collected: there is
     * no store for the cancellation event (owner ruling, 2026-12-08).
     */
    cancelReason: text('cancel_reason'),
    /** Where a pause ends and the charge resumes (PSB-001). */
    pauseUntil: text('pause_until'),
    pausedAt: text('paused_at'),
    /** When the resume notice went out, so it goes once (PSB-003 rule 1). */
    resumeNoticedAt: text('resume_noticed_at'),
    /** The renewal instant the last reminder was sent for (RNM-002 rule 2). */
    lastRemindedFor: text('last_reminded_for'),
    /** Seats the period is billed for; the seat limit itself comes from the entitlements. */
    seats: integer('seats').notNull().default(1),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_subscriptions_workspace_uq').on(t.workspaceId)],
)

export type WorkspaceSubscriptionRow = typeof workspaceSubscriptions.$inferSelect

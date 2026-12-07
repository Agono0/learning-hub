/**
 * The workspace subscription row (SUB-1): the only reader and writer of `workspace_subscriptions`.
 *
 * Why it lives here. `packages/core/src/billing/subscription-row.ts` holds the rules (what a period
 * end means, when renewal stops, what a pause moves); this file holds the row. Nothing else writes
 * the table, so "when do we charge again" has one answer and one author.
 *
 * Two behaviours worth knowing before you call it:
 *
 * - `settleWorkspaceSubscription` derives the state at `now` (a cancelled period that has ended
 *   reads `ended`, a pause whose date arrived reads `active`) and writes the result back when it
 *   differs, so no background job is needed for the screen to be honest. It is safe to call on
 *   every read: an unchanged row writes nothing.
 * - `openSubscriptionPeriod` refuses to overwrite a row that exists. A second period is a new row
 *   state through `saveWorkspaceSubscription`, never a silent reset of a cancellation.
 */
import { eq } from 'drizzle-orm'
import {
  settleSubscription,
  subscriptionFromPeriod,
  type SubscriptionPeriod,
  type SubscriptionRow,
  type SubscriptionState,
} from '@learning-hub/core/billing/subscription-row'
import { getDb, type LearningHubDB } from '../client'
import { workspaceSubscriptions } from '../schema'

type Row = typeof workspaceSubscriptions.$inferSelect

function toSubscriptionRow(row: Row): SubscriptionRow {
  return {
    workspaceId: row.workspaceId,
    planId: row.planId,
    state: row.state as SubscriptionState,
    billingPeriod: row.billingPeriod as SubscriptionPeriod,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    renewalAt: row.renewalAt,
    trialStartedAt: row.trialStartedAt,
    trialEndsAt: row.trialEndsAt,
    trialRemindersSent: (row.trialRemindersSent ?? []) as SubscriptionRow['trialRemindersSent'],
    cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    cancelledAt: row.cancelledAt,
    cancelReason: row.cancelReason,
    pauseUntil: row.pauseUntil,
    pausedAt: row.pausedAt,
    resumeNoticedAt: row.resumeNoticedAt,
    lastRemindedFor: row.lastRemindedFor,
    seats: row.seats,
  }
}

function toColumns(
  row: SubscriptionRow,
  now: string,
): Omit<Row, 'id' | 'createdAt' | 'updatedAt'> & { updatedAt: string } {
  return {
    workspaceId: row.workspaceId,
    planId: row.planId,
    state: row.state,
    billingPeriod: row.billingPeriod,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    renewalAt: row.renewalAt,
    trialStartedAt: row.trialStartedAt,
    trialEndsAt: row.trialEndsAt,
    trialRemindersSent: [...row.trialRemindersSent],
    cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    cancelledAt: row.cancelledAt,
    cancelReason: row.cancelReason,
    pauseUntil: row.pauseUntil,
    pausedAt: row.pausedAt,
    resumeNoticedAt: row.resumeNoticedAt,
    lastRemindedFor: row.lastRemindedFor,
    seats: row.seats,
    updatedAt: now,
  }
}

/** The workspace's subscription, or null when it never opened a paid period. */
export function getWorkspaceSubscription(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): SubscriptionRow | null {
  const row = db
    .select()
    .from(workspaceSubscriptions)
    .where(eq(workspaceSubscriptions.workspaceId, workspaceId))
    .get()
  return row ? toSubscriptionRow(row) : null
}

/**
 * The row as stored, with the id the database assigned. `workspace_subscriptions.id` is an integer
 * the row gets on insert, so a caller that has to name the row it just wrote (an audit target, say)
 * reads it from here instead of inventing one out of the workspace id. The rest of the app still
 * sees `SubscriptionRow`; this only widens the value `saveWorkspaceSubscription` hands back.
 */
export type SavedSubscriptionRow = SubscriptionRow & { id: number }

/**
 * Write the row as given, replacing the workspace's existing one. The caller owns the rules. The
 * returned row is the same data plus the stored id, read back from the write itself.
 */
export function saveWorkspaceSubscription(
  row: SubscriptionRow,
  now: string = new Date().toISOString(),
  db: LearningHubDB = getDb(),
): SavedSubscriptionRow {
  const saved = db
    .insert(workspaceSubscriptions)
    .values({ ...toColumns(row, now), createdAt: now })
    .onConflictDoUpdate({
      target: workspaceSubscriptions.workspaceId,
      set: toColumns(row, now),
    })
    .returning({ id: workspaceSubscriptions.id })
    .all()[0]!
  return { ...row, id: saved.id }
}

/**
 * Open a paid period for a workspace that has none. The period end comes from the billing period
 * (`addPeriods`, one whole period), so the first row cannot disagree with the pause arithmetic.
 */
export function openSubscriptionPeriod(input: {
  workspaceId: string
  planId: string
  billingPeriod: SubscriptionPeriod
  periodStart: string
  seats?: number
  now?: string
}): SubscriptionRow {
  const existing = getWorkspaceSubscription(input.workspaceId)
  if (existing) return existing
  const row = subscriptionFromPeriod({
    workspaceId: input.workspaceId,
    planId: input.planId,
    billingPeriod: input.billingPeriod,
    periodStart: input.periodStart,
    seats: input.seats,
  })
  return saveWorkspaceSubscription(row, input.now ?? input.periodStart)
}

/**
 * The row as it stands at `now`, with the derived state persisted when it moved. A cancellation
 * whose period ended reads `ended` here even if no job ever ran, which is what keeps the screen and
 * the reminders from promising a renewal that will not happen.
 */
export function settleWorkspaceSubscription(
  workspaceId: string,
  now: string,
): SubscriptionRow | null {
  const row = getWorkspaceSubscription(workspaceId)
  if (row === null) return null
  const settled = settleSubscription(row, now)
  if (settled === row) return row
  return saveWorkspaceSubscription(settled, now)
}

/** Record that a notice went out, so the same one is not sent twice (RNM-002, PSB-003, TRI-003). */
export function markSubscriptionNotice(input: {
  workspaceId: string
  kind: 'trial-midway' | 'trial-before-end' | 'renewal' | 'resume' | 'period-ended'
  at: string
  renewalAt?: string | null
}): SubscriptionRow | null {
  const row = getWorkspaceSubscription(input.workspaceId)
  if (row === null) return null
  const next: SubscriptionRow =
    input.kind === 'renewal'
      ? { ...row, lastRemindedFor: input.renewalAt ?? row.renewalAt }
      : input.kind === 'resume'
        ? { ...row, resumeNoticedAt: input.at }
        : input.kind === 'period-ended'
          ? { ...row, state: 'ended', renewalAt: null }
          : {
              ...row,
              trialRemindersSent: [
                ...row.trialRemindersSent.filter(
                  (k) => k !== (input.kind === 'trial-midway' ? 'midway' : 'before-end'),
                ),
                input.kind === 'trial-midway' ? 'midway' : 'before-end',
              ],
            }
  return saveWorkspaceSubscription(next, input.at)
}

/**
 * Every workspace with a subscription row: what a scheduled notice run iterates over.
 *
 * It takes no caller and filters on nothing, so it answers with every workspace's row at once. That
 * is right for the notice run it is written for and wrong for anything a session calls: a route
 * wired to it would hand one workspace another's plan, seats and period dates. A member-facing
 * caller needs a `workspaceId` argument filtered with
 * `eq(workspaceSubscriptions.workspaceId, workspaceId)` first, or its own scoped query.
 *
 * NO CALL SITE YET. Only the tests call it; the notice run that will is not on main.
 */
export function listWorkspaceSubscriptions(db: LearningHubDB = getDb()): SubscriptionRow[] {
  return db.select().from(workspaceSubscriptions).all().map(toSubscriptionRow)
}

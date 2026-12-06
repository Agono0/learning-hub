/**
 * Account deletion: the request, the run, the pauses and the audit row (spec 22.17).
 *
 * `packages/core/src/deletion` decides everything; these four tables only store the decisions:
 *
 *   deletion_requests  one row per request, holding the scope, the counts the person was shown and
 *                      the scheduled date. `account_id` is the person's key, so the row is one of
 *                      the rows the deletion is about (see `OPERATIONAL_TABLES` in
 *                      ./deletion-inventory: the run removes it itself when the scope is the whole
 *                      account, and leaves it for a partial scope so the person can read what was
 *                      done).
 *   deletion_runs      one row per run, with counts per registry entry and no identifier at all
 *                      (REL-1905 rule 3), plus the backup generation that was current (REL-1906
 *                      rule 5).
 *   deletion_pauses    one row per pause, with the reason, the deadline and how it was resolved
 *                      (REL-1908).
 *   deletion_audit     one row per deleted account, holding the irreversible ref the anonymised
 *                      rows carry and the counts, so a restore can re-apply the deletion (REL-1906
 *                      rule 3) without the table becoming a copy of who was deleted.
 */
import { index, integer, text, sqliteTable as table } from 'drizzle-orm/sqlite-core'

export const DELETION_REQUEST_STATES = [
  'scheduled',
  'cancelled',
  'completed',
  'paused',
  'failed',
] as const
export type DeletionRequestState = (typeof DELETION_REQUEST_STATES)[number]

export const DELETION_PAUSE_REASONS = [
  'course-with-learners-no-coauthor',
  'group-with-members-no-coleader',
  'shared-plan-copied-by-others',
] as const
export type DeletionPauseReason = (typeof DELETION_PAUSE_REASONS)[number]

export const deletionRequests = table(
  'deletion_requests',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    scope: text('scope').notNull(),
    countsJson: text('counts_json', { mode: 'json' })
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    requestedAt: text('requested_at').notNull(),
    scheduledFor: text('scheduled_for').notNull(),
    state: text('state').$type<DeletionRequestState>().notNull().default('scheduled'),
    attempts: integer('attempts').notNull().default(0),
    remindersSent: integer('reminders_sent').notNull().default(0),
    lastError: text('last_error'),
    cancelledAt: text('cancelled_at'),
    completedAt: text('completed_at'),
  },
  (t) => [
    index('deletion_requests_account_idx').on(t.accountId),
    index('deletion_requests_state_idx').on(t.state),
  ],
)

export const deletionRuns = table('deletion_runs', {
  id: text('id').primaryKey(),
  startedAt: text('started_at').notNull(),
  finishedAt: text('finished_at').notNull(),
  accountsCompleted: integer('accounts_completed').notNull().default(0),
  accountsFailed: integer('accounts_failed').notNull().default(0),
  countsJson: text('counts_json', { mode: 'json' })
    .$type<Record<string, number>>()
    .notNull()
    .default({}),
  backupGeneration: text('backup_generation').notNull().default('none'),
})

export const deletionPauses = table(
  'deletion_pauses',
  {
    id: text('id').primaryKey(),
    requestId: text('request_id')
      .notNull()
      .references(() => deletionRequests.id, { onDelete: 'cascade' }),
    reason: text('reason').$type<DeletionPauseReason>().notNull(),
    raisedAt: text('raised_at').notNull(),
    resolveAfter: text('resolve_after').notNull(),
    resolvedAt: text('resolved_at'),
    resolution: text('resolution'),
  },
  (t) => [index('deletion_pauses_request_idx').on(t.requestId)],
)

export const deletionAudit = table(
  'deletion_audit',
  {
    id: text('id').primaryKey(),
    /** The irreversible ref the anonymised rows carry; never the account id (REL-1905 rule 3). */
    accountRef: text('account_ref').notNull(),
    at: text('at').notNull(),
    countsJson: text('counts_json', { mode: 'json' })
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    backupGeneration: text('backup_generation').notNull().default('none'),
  },
  (t) => [index('deletion_audit_ref_idx').on(t.accountRef)],
)

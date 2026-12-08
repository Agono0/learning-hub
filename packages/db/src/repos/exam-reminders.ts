/**
 * Exam reminder settings and pending reminder rows (spec 24.13 ARE-158+,
 * 24.53 ARE-426+). The schedule math lives in
 * `@learning-hub/core/exam-dates/reminders`; this file stores it.
 *
 * Invariants kept here:
 * - a date with no settings row reads as the default cadence (ARE-426 rules
 *   1 and 5); saving writes the whole cadence, so the per-exam cadence is
 *   always the override, never the default;
 * - the reconcile is the only writer of pending rows: it creates what the
 *   schedule names, moves a pending row whose instant changed, and cancels a
 *   pending row whose milestone is gone. A delivered or suppressed row is
 *   history and is never touched;
 * - settling a due row writes `delivered` or `suppressed` once, guarded in
 *   the statement, so a milestone cannot fire twice (ARE-158 acceptance).
 */
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'
import {
  DEFAULT_REMINDER_SETTINGS,
  planReminderReconcile,
  validateReminderSettings,
  type ExamReminderSettings,
  type ReminderMilestone,
  type ExamReminderTarget,
  type PlannedReminder,
  type StoredReminder,
} from '@learning-hub/core/exam-dates'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { examDateReminderSettings, examDateReminders, examDates } from '../schema'
import { installScopeMatches } from './install-scope'

export interface ExamReminderOptions {
  db?: LearningHubDB
  now?: Date
}

export interface ExamReminderWorkspaceOptions extends ExamReminderOptions {
  workspaceId: string | null
}

const nowIso = (opts: ExamReminderOptions) => (opts.now ?? new Date()).toISOString()

function examWorkspacePredicate(workspaceId: string | null) {
  // The install's own scope answers to two spellings - `null` and the `'local'` sentinel - and
  // `installScopeMatches` is the one rule that says so (#8304).
  return installScopeMatches(examDates.workspaceId, workspaceId)
}

export type StoredExamReminder = typeof examDateReminders.$inferSelect

// ─── Settings (the per-exam cadence) ───────────────────────────────────────

/** The cadence of one exam date: the stored row, or the default when there is none. */
export function getExamReminderSettings(
  examDateId: number,
  opts: ExamReminderWorkspaceOptions,
): ExamReminderSettings {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(examDateReminderSettings)
    .where(
      and(
        eq(examDateReminderSettings.examDateId, examDateId),
        inArray(
          examDateReminderSettings.examDateId,
          db
            .select({ id: examDates.id })
            .from(examDates)
            .where(examWorkspacePredicate(opts.workspaceId)),
        ),
      ),
    )
    .get()
  if (!row)
    return { ...DEFAULT_REMINDER_SETTINGS, milestones: [...DEFAULT_REMINDER_SETTINGS.milestones] }
  return {
    milestones: row.milestones as ReminderMilestone[],
    morningOf: row.morningOf,
    morningTime: row.morningTime,
  }
}

/** Save the whole cadence of one exam date. Validation runs here as the backstop. */
export function saveExamReminderSettings(
  examDateId: number,
  settings: ExamReminderSettings,
  opts: ExamReminderWorkspaceOptions,
): void {
  const violations = validateReminderSettings(settings)
  if (violations.length > 0) {
    throw new ValidationError(
      `Invalid reminder settings: ${violations.map((v) => v.code).join(', ')}`,
    )
  }
  const db = opts.db ?? getDb()
  const values = {
    milestones: [...settings.milestones],
    morningOf: settings.morningOf,
    morningTime: settings.morningTime,
    updatedAt: nowIso(opts),
  }
  if (
    !db
      .select({ id: examDates.id })
      .from(examDates)
      .where(and(eq(examDates.id, examDateId), examWorkspacePredicate(opts.workspaceId)))
      .get()
  )
    return
  db.insert(examDateReminderSettings)
    .values({ examDateId, ...values })
    .onConflictDoUpdate({ target: examDateReminderSettings.examDateId, set: values })
    .run()
}

// ─── Pending rows ──────────────────────────────────────────────────────────

/** Every reminder row of one exam date, pending and settled, soonest first. */
export function listExamReminders(
  examDateId: number,
  opts: ExamReminderWorkspaceOptions,
): StoredExamReminder[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examDateReminders)
    .where(
      and(
        eq(examDateReminders.examDateId, examDateId),
        inArray(
          examDateReminders.examDateId,
          db
            .select({ id: examDates.id })
            .from(examDates)
            .where(examWorkspacePredicate(opts.workspaceId)),
        ),
      ),
    )
    .orderBy(asc(examDateReminders.dueAt), asc(examDateReminders.id))
    .all()
}

/**
 * Bring one exam date's stored rows in line with its schedule: create the
 * named rows, move the pending ones whose instant changed, cancel the
 * pending ones whose milestone is gone. Settled rows are history and are
 * left alone (ARE-426 rule 4).
 */
export function reconcileExamReminders(
  target: ExamReminderTarget,
  desired: readonly PlannedReminder[],
  opts: ExamReminderWorkspaceOptions,
): { created: number; moved: number; cancelled: number } {
  const db = opts.db ?? getDb()
  if (
    !db
      .select({ id: examDates.id })
      .from(examDates)
      .where(and(eq(examDates.id, target.id), examWorkspacePredicate(opts.workspaceId)))
      .get()
  )
    return { created: 0, moved: 0, cancelled: 0 }
  const stored: StoredReminder[] = listExamReminders(target.id, opts).map((row) => ({
    id: row.id,
    reminderKey: row.reminderKey,
    dueAt: row.dueAt,
    state: row.state,
  }))
  const plan = planReminderReconcile(desired, stored)
  const at = nowIso(opts)
  const workspaceDateIds = db
    .select({ id: examDates.id })
    .from(examDates)
    .where(examWorkspacePredicate(opts.workspaceId))
  for (const row of plan.create) {
    db.insert(examDateReminders)
      .values({
        examDateId: target.id,
        reminderKey: row.key,
        kind: row.kind,
        daysBefore: row.daysBefore,
        dueAt: row.dueAt,
        daysLeft: row.daysLeft,
        examTime: row.examTime,
        state: 'pending',
        decision: null,
        createdAt: at,
        updatedAt: at,
      })
      .run()
  }
  for (const row of plan.move) {
    db.update(examDateReminders)
      .set({ dueAt: row.dueAt, daysLeft: row.daysLeft, examTime: row.examTime, updatedAt: at })
      .where(
        and(
          eq(examDateReminders.id, row.id),
          eq(examDateReminders.examDateId, target.id),
          eq(examDateReminders.state, 'pending'),
          inArray(examDateReminders.examDateId, workspaceDateIds),
        ),
      )
      .run()
  }
  for (const id of plan.cancelIds) {
    db.delete(examDateReminders)
      .where(
        and(
          eq(examDateReminders.id, id),
          eq(examDateReminders.examDateId, target.id),
          eq(examDateReminders.state, 'pending'),
          inArray(examDateReminders.examDateId, workspaceDateIds),
        ),
      )
      .run()
  }
  return { created: plan.create.length, moved: plan.move.length, cancelled: plan.cancelIds.length }
}

/**
 * Remove every pending row of an exam date that is being deleted: its
 * reminders are removed, never fired (C3 done-when). Settled rows stay as
 * history the notification center already logged.
 */
export function cancelExamRemindersFor(examDateId: number, opts: ExamReminderOptions = {}): number {
  const db = opts.db ?? getDb()
  return db
    .delete(examDateReminders)
    .where(
      and(eq(examDateReminders.examDateId, examDateId), eq(examDateReminders.state, 'pending')),
    )
    .returning({ id: examDateReminders.id })
    .all().length
}

/** Remove pending reminders only when their exam date belongs to the caller workspace. */
export function cancelExamRemindersForWorkspace(
  examDateId: number,
  opts: ExamReminderWorkspaceOptions,
): number {
  const db = opts.db ?? getDb()
  return db
    .delete(examDateReminders)
    .where(
      and(
        eq(examDateReminders.examDateId, examDateId),
        eq(examDateReminders.state, 'pending'),
        inArray(
          examDateReminders.examDateId,
          db
            .select({ id: examDates.id })
            .from(examDates)
            .where(and(eq(examDates.id, examDateId), examWorkspacePredicate(opts.workspaceId))),
        ),
      ),
    )
    .returning({ id: examDateReminders.id })
    .all().length
}

/** Every pending row due at `nowMs`, across all exam dates, soonest first. */
export function listDueExamReminders(
  nowMs: number,
  opts: ExamReminderWorkspaceOptions,
): StoredExamReminder[] {
  const db = opts.db ?? getDb()
  const workspaceDateIds = db
    .select({ id: examDates.id })
    .from(examDates)
    .where(examWorkspacePredicate(opts.workspaceId))
  return db
    .select()
    .from(examDateReminders)
    .where(
      and(
        eq(examDateReminders.state, 'pending'),
        inArray(examDateReminders.examDateId, workspaceDateIds),
      ),
    )
    .orderBy(asc(examDateReminders.dueAt), asc(examDateReminders.id))
    .all()
    .filter((row) => Date.parse(row.dueAt) <= nowMs)
}

export type SettleState = 'delivered' | 'suppressed'

/**
 * Settle one due row with its delivery decision. The state guard is in the
 * statement, so a row settled by another caller first is reported as missed
 * rather than settled twice.
 */
export function settleExamReminder(
  id: number,
  decision: string,
  state: SettleState,
  opts: ExamReminderWorkspaceOptions,
): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(examDateReminders)
      .set({ state, decision, updatedAt: nowIso(opts) })
      .where(
        and(
          eq(examDateReminders.id, id),
          eq(examDateReminders.state, 'pending'),
          inArray(
            examDateReminders.examDateId,
            db
              .select({ id: examDates.id })
              .from(examDates)
              .where(examWorkspacePredicate(opts.workspaceId)),
          ),
        ),
      )
      .returning({ id: examDateReminders.id })
      .all().length > 0
  )
}

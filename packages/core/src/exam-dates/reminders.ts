/**
 * Exam reminders (spec 24.13 ARE-158+, 24.53 ARE-426+). Pure: every instant
 * comes from the exam's day key, its zone and a clock the caller passes, so
 * the same inputs always plan the same reminders and a test pins every rule.
 *
 * What this module is: the schedule math for the reminders a learner gets
 * around an exam date, and the reconcile plan that keeps the stored pending
 * rows matching it. What it is not: a sender. There is no mail sender in
 * this tree (24.07 B2), so a due reminder becomes a notification-center item
 * through the `exam_countdown` channel and nothing else.
 *
 * Rule notes:
 * - The milestones are the learner's choice from 30, 14, 7, 3, 1 days plus
 *   the same-day morning (ARE-158 rule 1). The default set is 7, 1 and the
 *   morning-of (ARE-426 rule 1); ARE-158's "none on by default beyond 7 and
 *   1" is the older statement of the same default and the depth file wins.
 * - Days left and the fire day are computed in the exam's own zone when it
 *   pins one, else in the reader's (ARE-158 rules 2-3, ARE-083). A day key
 *   never shifts across zones (ARE-080 rule 1), so the milestone day is the
 *   exam's day key minus the milestone, read as a plain day.
 * - An archived exam emits nothing (ARE-158 rule 4). A deleted exam's
 *   pending rows are removed by the caller, never fired.
 * - A cadence change applies to the future: pending rows reschedule cleanly
 *   and a delivered or suppressed milestone never refires (ARE-426 rule 4).
 * - The per-exam cadence overrides the default, never the other way
 *   (ARE-426 rule 5): the stored settings row IS the cadence.
 */
import { addDaysToDayKey, instantFromWall, parseDayKey } from '../time-prefs'
import { isIsoDayKey, isValidZone, isWallClock } from './dates'

/** The milestones a learner may pick, in days before the exam (ARE-158 rule 1). */
export const REMINDER_MILESTONES = [30, 14, 7, 3, 1] as const
export type ReminderMilestone = (typeof REMINDER_MILESTONES)[number]

/** Wall clock a reminder fires at when the learner set no other (morning-of and milestones). */
export const DEFAULT_MORNING_TIME = '08:00'

export interface ExamReminderSettings {
  /** Chosen day-milestones, each toggleable (ARE-426 rule 1). */
  milestones: ReminderMilestone[]
  /** The same-day morning reminder (ARE-158 rule 1). */
  morningOf: boolean
  /** HH:MM wall clock in the reminder zone. */
  morningTime: string
}

/** 7 and 1 days plus the same-day morning (ARE-426 rule 1). */
export const DEFAULT_REMINDER_SETTINGS: ExamReminderSettings = {
  milestones: [7, 1],
  morningOf: true,
  morningTime: DEFAULT_MORNING_TIME,
}

export interface ReminderSettingsViolation {
  path: string
  code: string
}

/** Every problem with a settings draft, or an empty list. */
export function validateReminderSettings(input: {
  milestones: readonly number[]
  morningOf: boolean
  morningTime: string
}): ReminderSettingsViolation[] {
  const out: ReminderSettingsViolation[] = []
  const seen = new Set<number>()
  for (const m of input.milestones) {
    if (!(REMINDER_MILESTONES as readonly number[]).includes(m) || seen.has(m)) {
      out.push({ path: 'milestones', code: 'milestone_unknown' })
      break
    }
    seen.add(m)
  }
  if (!isWallClock(input.morningTime)) out.push({ path: 'morningTime', code: 'time_invalid' })
  return out
}

/** The exam date a reminder schedule is computed from. */
export interface ExamReminderTarget {
  id: number
  title: string
  /** ISO day key (YYYY-MM-DD). */
  date: string
  /** Optional start clock, HH:MM in the date's zone; null for an all-day date. */
  time: string | null
  /** IANA zone the date is read in, or null to follow the reader's zone. */
  zoneId: string | null
  /** Set once the date passed into history; an archived exam emits nothing (ARE-158 rule 4). */
  archivedAt: string | null
}

export type ReminderKind = 'milestone' | 'morning_of'

/** One reminder instance in a schedule. */
export interface PlannedReminder {
  /** Stable id within one exam date: `milestone-7` or `morning-of`. */
  key: string
  kind: ReminderKind
  /** Days before the exam a milestone fires; 0 for the morning-of. */
  daysBefore: number
  /** The instant it fires, ISO. */
  dueAt: string
  /** Days left when it fires, for the banner (ARE-158 rule 2). */
  daysLeft: number
  /** The exam's own clock on the day, for the morning-of notice (ARE-426 rule 2). */
  examTime: string | null
}

/** The zone a date's reminders count down in: its own when pinned, else the reader's. */
export function reminderZone(
  target: Pick<ExamReminderTarget, 'zoneId'>,
  readerZone: string,
): string {
  return target.zoneId ?? readerZone
}

/**
 * The reminders an exam date should have pending after `nowMs`, soonest
 * first. A milestone whose fire moment already passed is not created: a
 * reminder cannot fire once per exam in the past. An archived date plans
 * nothing (ARE-158 rule 4).
 */
export function planExamReminders(
  target: ExamReminderTarget,
  settings: ExamReminderSettings,
  nowMs: number,
  readerZone: string,
): PlannedReminder[] {
  if (target.archivedAt !== null) return []
  if (!isIsoDayKey(target.date)) return []
  const zone = reminderZone(target, isValidZone(readerZone) ? readerZone : 'UTC')
  const [hour, minute] = settings.morningTime.split(':').map(Number)
  const fireAt = (dateKey: string): number => {
    const parts = parseDayKey(dateKey)!
    return instantFromWall(
      zone,
      parts.year,
      parts.month,
      parts.day,
      hour ?? 8,
      minute ?? 0,
    ).getTime()
  }
  const out: PlannedReminder[] = []
  const milestones = [...new Set(settings.milestones)].sort((a, b) => b - a)
  for (const m of milestones) {
    const dueAt = fireAt(addDaysToDayKey(target.date, -m))
    if (dueAt <= nowMs) continue
    out.push({
      key: `milestone-${m}`,
      kind: 'milestone',
      daysBefore: m,
      dueAt: new Date(dueAt).toISOString(),
      daysLeft: m,
      examTime: null,
    })
  }
  if (settings.morningOf) {
    const dueAt = fireAt(target.date)
    // A same-day morning that already passed cannot still fire this exam.
    if (dueAt > nowMs) {
      out.push({
        key: 'morning-of',
        kind: 'morning_of',
        daysBefore: 0,
        dueAt: new Date(dueAt).toISOString(),
        daysLeft: 0,
        examTime: target.time,
      })
    }
  }
  return out.sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.key.localeCompare(b.key))
}

/** A stored reminder row, as the reconcile reads it. */
export interface StoredReminder {
  id: number
  reminderKey: string
  dueAt: string
  state: 'pending' | 'delivered' | 'suppressed'
}

export interface ReminderReconcilePlan {
  /** Instances with no stored row yet. */
  create: PlannedReminder[]
  /** Pending rows whose instant moved (the date or the cadence changed). */
  move: { id: number; dueAt: string; daysLeft: number; examTime: string | null }[]
  /** Pending rows no longer in the schedule (milestone off, exam archived). */
  cancelIds: number[]
}

/**
 * Diff the schedule against the stored rows (ARE-426 rule 4). A pending row
 * whose key survives moves to the new instant; a pending row whose key is
 * gone is cancelled; a delivered or suppressed row is history and is left
 * alone either way, so a milestone never fires twice.
 */
export function planReminderReconcile(
  desired: readonly PlannedReminder[],
  stored: readonly StoredReminder[],
): ReminderReconcilePlan {
  const byKey = new Map(stored.map((row) => [row.reminderKey, row]))
  const create: PlannedReminder[] = []
  const move: ReminderReconcilePlan['move'] = []
  for (const plan of desired) {
    const existing = byKey.get(plan.key)
    if (!existing) {
      create.push(plan)
      continue
    }
    if (existing.state !== 'pending') continue
    if (existing.dueAt !== plan.dueAt) {
      move.push({
        id: existing.id,
        dueAt: plan.dueAt,
        daysLeft: plan.daysLeft,
        examTime: plan.examTime,
      })
    }
  }
  const desiredKeys = new Set(desired.map((plan) => plan.key))
  const cancelIds = stored
    .filter((row) => row.state === 'pending' && !desiredKeys.has(row.reminderKey))
    .map((row) => row.id)
  return { create, move, cancelIds }
}

/** Pending rows due at `nowMs`, soonest first. */
export function dueReminders<T extends StoredReminder>(stored: readonly T[], nowMs: number): T[] {
  return stored
    .filter((row) => row.state === 'pending' && Date.parse(row.dueAt) <= nowMs)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.id - b.id)
}

/** What the notification-center item says (ARE-158 rule 2, ARE-426 rule 2). */
export interface ReminderNotice {
  title: string
  body: string
}

/**
 * The banner text for one firing reminder: it names the exam and the days
 * left, and the morning-of names the exam's own clock when it has one. The
 * score is never part of a banner (ARE-159 rule 1's shape, applied here).
 */
export function reminderNotice(
  plan: Pick<PlannedReminder, 'kind' | 'daysLeft' | 'examTime' | 'dueAt'>,
  examTitle: string,
): ReminderNotice {
  if (plan.kind === 'morning_of') {
    return {
      title: `${examTitle} is today`,
      body: plan.examTime
        ? `Your exam starts at ${plan.examTime}. Good luck.`
        : 'Your exam is today. Good luck.',
    }
  }
  const days = plan.daysLeft === 1 ? '1 day' : `${plan.daysLeft} days`
  return {
    title: `${examTitle} in ${days}`,
    body: `Your exam is in ${days}, on ${plan.dueAt.slice(0, 10)}.`,
  }
}

/**
 * Learning HUB, habit plans repository (bundle 5 slice 5m, spec 08 file 04).
 *
 * Reads and writes the `habit_plans` and `habit_entries` tables. The rules
 * (schedule, streak, repair, skip, stats) live in `@learning-hub/core`; this
 * file only stores their inputs and results. Nothing here changes the
 * original `habits` or `habit_logs` tables: legacy check-ins are merged in
 * when reading, and an entry for the same day wins over a legacy log.
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  validateSchedule,
  validateTarget,
  type HabitSchedule,
  type HabitTarget,
  type WeekStart,
} from '@learning-hub/core/habits/schedule'
import {
  type HabitContext,
  type HabitEntry,
  type HabitEntryState,
} from '@learning-hub/core/habits/streak'
import { getDb, type LearningHubDB } from '../client'
import { habitEntries, habitLogs, habitPlans } from '../schema'

export type HabitPlanRow = typeof habitPlans.$inferSelect
export type HabitEntryRow = typeof habitEntries.$inferSelect

/** The plan as the rules read it, with JSON columns parsed. */
export interface HabitPlan {
  habitId: number
  schedule: HabitSchedule
  target: HabitTarget | null
  pausedFrom: string | null
  pausedTo: string | null
  reminderMinutes: number | null
  stackAfter: string | null
  weekStart: WeekStart
  lateNight: boolean
  createdOn: string
}

export interface HabitPlanPatch {
  schedule?: HabitSchedule
  target?: HabitTarget | null
  pausedFrom?: string | null
  pausedTo?: string | null
  reminderMinutes?: number | null
  stackAfter?: string | null
  weekStart?: WeekStart
  lateNight?: boolean
}

/** Parse a stored JSON column; a corrupt value falls back instead of throwing. */
function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function toPlan(row: HabitPlanRow): HabitPlan {
  return {
    habitId: row.habitId,
    schedule: parseJson<HabitSchedule>(row.schedule, { type: 'daily' }),
    target: parseJson<HabitTarget | null>(row.target, null),
    pausedFrom: row.pausedFrom,
    pausedTo: row.pausedTo,
    reminderMinutes: row.reminderMinutes,
    stackAfter: row.stackAfter,
    weekStart: (row.weekStart === 0 || row.weekStart === 6 ? row.weekStart : 1) as WeekStart,
    lateNight: row.lateNight,
    createdOn: row.createdOn,
  }
}

/** The saved plan, or null when the habit still has the defaults. */
export function getHabitPlan(habitId: number, opts: { db?: LearningHubDB } = {}): HabitPlan | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(habitPlans).where(eq(habitPlans.habitId, habitId)).get()
  return row ? toPlan(row) : null
}

/** Validation messages for a patch (empty when it is valid). */
export function validateHabitPlanPatch(patch: HabitPlanPatch): string[] {
  const errors: string[] = []
  if (patch.schedule) errors.push(...validateSchedule(patch.schedule))
  if (patch.target) errors.push(...validateTarget(patch.target))
  if (
    patch.reminderMinutes != null &&
    (!Number.isInteger(patch.reminderMinutes) ||
      patch.reminderMinutes < 0 ||
      patch.reminderMinutes > 1439)
  ) {
    errors.push('Reminder time must be a minute of the day (0 to 1439).')
  }
  return errors
}

/**
 * Create or update a plan. `today` is the local date used as the creation
 * day on first save (the streak cap counts from it).
 */
export function saveHabitPlan(
  habitId: number,
  patch: HabitPlanPatch,
  today: string,
  opts: { db?: LearningHubDB; now?: Date } = {},
): HabitPlan {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  const existing = getHabitPlan(habitId, { db })
  const merged = {
    schedule: JSON.stringify(patch.schedule ?? existing?.schedule ?? { type: 'daily' }),
    target: JSON.stringify(patch.target === undefined ? (existing?.target ?? null) : patch.target),
    pausedFrom: patch.pausedFrom === undefined ? (existing?.pausedFrom ?? null) : patch.pausedFrom,
    pausedTo: patch.pausedTo === undefined ? (existing?.pausedTo ?? null) : patch.pausedTo,
    reminderMinutes:
      patch.reminderMinutes === undefined
        ? (existing?.reminderMinutes ?? null)
        : patch.reminderMinutes,
    stackAfter: patch.stackAfter === undefined ? (existing?.stackAfter ?? null) : patch.stackAfter,
    weekStart: patch.weekStart ?? existing?.weekStart ?? 1,
    lateNight: patch.lateNight ?? existing?.lateNight ?? false,
  }
  // A null target is stored as SQL NULL, not the text "null".
  const target = merged.target === 'null' ? null : merged.target
  db.insert(habitPlans)
    .values({
      habitId,
      ...merged,
      target,
      createdOn: existing?.createdOn ?? today,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: habitPlans.habitId,
      set: { ...merged, target, updatedAt: now },
    })
    .run()
  return getHabitPlan(habitId, { db })!
}

/** Entry row with the time it was written (for the 24 hour undo lock). */
export interface StoredHabitEntry extends HabitEntry {
  source: string
  createdAt: string
}

/**
 * All entries for a habit, oldest first. Legacy `habit_logs` days are merged
 * in as done entries (source `legacy`); an entry for the same day wins.
 */
export function listHabitEntries(
  habitId: number,
  opts: { db?: LearningHubDB } = {},
): StoredHabitEntry[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(habitEntries)
    .where(eq(habitEntries.habitId, habitId))
    .orderBy(asc(habitEntries.localDate))
    .all()
  const byDate = new Map<string, StoredHabitEntry>()
  for (const l of db.select().from(habitLogs).where(eq(habitLogs.habitId, habitId)).all()) {
    byDate.set(l.date, {
      localDate: l.date,
      state: 'done',
      source: 'legacy',
      createdAt: l.createdAt,
    })
  }
  for (const r of rows) {
    byDate.set(r.localDate, {
      localDate: r.localDate,
      state: r.state as HabitEntryState,
      ...(r.value == null ? {} : { value: r.value }),
      source: r.source,
      createdAt: r.createdAt,
    })
  }
  return [...byDate.values()].sort((a, b) => a.localDate.localeCompare(b.localDate))
}

/** Write one day's entry (replaces a previous entry for the same day). */
export function upsertHabitEntry(
  input: {
    habitId: number
    localDate: string
    state: HabitEntryState
    value?: number | null
    source?: string
  },
  opts: { db?: LearningHubDB; now?: Date } = {},
): void {
  const db = opts.db ?? getDb()
  const createdAt = (opts.now ?? new Date()).toISOString()
  db.insert(habitEntries)
    .values({
      habitId: input.habitId,
      localDate: input.localDate,
      state: input.state,
      value: input.value ?? null,
      source: input.source ?? 'app',
      createdAt,
    })
    .onConflictDoUpdate({
      target: [habitEntries.habitId, habitEntries.localDate],
      set: { state: input.state, value: input.value ?? null, createdAt },
    })
    .run()
}

/** Remove one day's entry (the undo). Returns whether a row was removed. */
export function deleteHabitEntry(
  habitId: number,
  localDate: string,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const res = db
    .delete(habitEntries)
    .where(and(eq(habitEntries.habitId, habitId), eq(habitEntries.localDate, localDate)))
    .run()
  return res.changes > 0
}

/** The rule context for a habit: plan settings or the daily defaults. */
export function habitContextFor(habitCreatedAt: string, plan: HabitPlan | null): HabitContext {
  return {
    schedule: plan?.schedule ?? { type: 'daily' },
    createdOn: plan?.createdOn ?? habitCreatedAt.slice(0, 10),
    pause: plan?.pausedFrom && plan.pausedTo ? { from: plan.pausedFrom, to: plan.pausedTo } : null,
    weekStart: plan?.weekStart ?? 1,
  }
}

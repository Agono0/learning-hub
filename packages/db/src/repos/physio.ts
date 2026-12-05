/**
 * Physiology repository — sleep, exercise, caffeine, and arousal tracking
 * mapped against retention and memory consolidation curves (Walker 2017, Stickgold 2005).
 */
import { rowLimit } from '../limits'
import { desc, eq, sql } from 'drizzle-orm'
import {
  PHYSIO_FIELDS,
  PHYSIO_LIMITS,
  caffeineCutoffAdvice,
  exerciseNudge,
  sleepVsRetention,
  arousalReading,
  type PhysioField,
  type SleepRetentionDay,
} from '@learning-hub/core/physio'
import { dayKey } from '@learning-hub/core/streaks'
import { getDb, type LearningHubDB } from '../client'
import { physioLog } from '../schema'
import { pendingTombstone } from '../sync'
import { withTransaction } from '../transaction'

export type PhysioLogRow = typeof physioLog.$inferSelect

export interface UpsertPhysioLogInput {
  date?: string
  sleepHours?: number | null
  sleepQuality?: number | null
  exerciseMinutes?: number | null
  exerciseHoursAfterLearning?: number | null
  caffeineCutoffHour?: number | null
  arousal?: number | null
  notes?: string | null
  /** Fields to set back to null. Defaults to none; null or missing values elsewhere leave a field unchanged. */
  clear?: PhysioField[]
  tzOffset?: number
}

export interface PhysioInsights {
  sleep: ReturnType<typeof sleepVsRetention>
  exercise: {
    hoursAfterLearning: number | null
    nudge: ReturnType<typeof exerciseNudge>
  }
  /** Cutoff hour for the assumed bedtime. No advice text: the app does not coach caffeine. */
  caffeine: { cutoffHour: number }
  arousal: {
    value: number | null
    zone: string
    advice: string
  }
}

export interface PhysioInsightsResult {
  history: PhysioLogRow[]
  insights: PhysioInsights
  bedtimeHour: number
}

const clamp = (min: number, max: number, v?: number | null): number | null =>
  v == null ? null : Math.min(max, Math.max(min, v))

/**
 * List physiology history logs ordered by date descending.
 */
export function listPhysioLogs(
  opts: {
    limit?: number
    db?: LearningHubDB
  } = {},
): PhysioLogRow[] {
  const db = opts.db ?? getDb()
  const limit = opts.limit ?? 120
  return db.select().from(physioLog).orderBy(desc(physioLog.date)).limit(rowLimit(limit)).all()
}

/**
 * Get physiology log for a specific date (YYYY-MM-DD).
 */
export function getPhysioLog(date: string, opts: { db?: LearningHubDB } = {}): PhysioLogRow | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(physioLog).where(eq(physioLog.date, date)).limit(1).all()
  return row ?? null
}

/**
 * Upsert daily physiology metrics (sleep, exercise, caffeine, arousal).
 * Idempotent per date: updates if exists, inserts if new.
 */
export function upsertPhysioLog(
  input: UpsertPhysioLogInput,
  opts: { db?: LearningHubDB } = {},
): { log: PhysioLogRow; created: boolean } {
  const db = opts.db ?? getDb()
  const date = input.date ?? dayKey(new Date(), input.tzOffset ?? 0)

  const values = {
    sleepHours: clamp(PHYSIO_LIMITS.sleepHours.min, PHYSIO_LIMITS.sleepHours.max, input.sleepHours),
    sleepQuality: clamp(
      PHYSIO_LIMITS.sleepQuality.min,
      PHYSIO_LIMITS.sleepQuality.max,
      input.sleepQuality,
    ),
    exerciseMinutes: clamp(
      PHYSIO_LIMITS.exerciseMinutes.min,
      PHYSIO_LIMITS.exerciseMinutes.max,
      input.exerciseMinutes,
    ),
    exerciseHoursAfterLearning: clamp(
      PHYSIO_LIMITS.exerciseHoursAfterLearning.min,
      PHYSIO_LIMITS.exerciseHoursAfterLearning.max,
      input.exerciseHoursAfterLearning,
    ),
    caffeineCutoffHour: clamp(
      PHYSIO_LIMITS.caffeineCutoffHour.min,
      PHYSIO_LIMITS.caffeineCutoffHour.max,
      input.caffeineCutoffHour,
    ),
    arousal: clamp(PHYSIO_LIMITS.arousal.min, PHYSIO_LIMITS.arousal.max, input.arousal),
    notes: input.notes?.trim() || null,
  }

  const cleared = new Set<PhysioField>(input.clear ?? [])
  for (const field of cleared) {
    if (!PHYSIO_FIELDS.includes(field)) throw new RangeError(`unknown field to clear: ${field}`)
    if (values[field] != null) {
      throw new RangeError(`${field} cannot be set and cleared in the same save`)
    }
  }

  // Read and write in one immediate transaction, so two first saves for a date merge instead of
  // the second one failing on the unique date index.
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const existing = getPhysioLog(date, { db: handle })
    if (existing) {
      const [row] = handle
        .update(physioLog)
        .set({
          sleepHours: cleared.has('sleepHours') ? null : (values.sleepHours ?? existing.sleepHours),
          sleepQuality: cleared.has('sleepQuality')
            ? null
            : (values.sleepQuality ?? existing.sleepQuality),
          exerciseMinutes: cleared.has('exerciseMinutes')
            ? null
            : (values.exerciseMinutes ?? existing.exerciseMinutes),
          exerciseHoursAfterLearning: cleared.has('exerciseHoursAfterLearning')
            ? null
            : (values.exerciseHoursAfterLearning ?? existing.exerciseHoursAfterLearning),
          caffeineCutoffHour: cleared.has('caffeineCutoffHour')
            ? null
            : (values.caffeineCutoffHour ?? existing.caffeineCutoffHour),
          arousal: cleared.has('arousal') ? null : (values.arousal ?? existing.arousal),
          notes: cleared.has('notes') ? null : (values.notes ?? existing.notes),
        })
        .where(eq(physioLog.date, date))
        .returning()
        .all()

      return { log: row!, created: false }
    }

    const [row] = handle
      .insert(physioLog)
      .values({ date, ...values })
      .returning()
      .all()

    return { log: row!, created: true }
  }, db)
}

/**
 * Delete one day's log. Records a sync tombstone so a restored or synced copy
 * does not bring the day back. Returns false when the date has no row.
 */
export function deletePhysioLog(date: string, opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  const existing = getPhysioLog(date, { db })
  if (!existing) return false
  const commit = pendingTombstone('physio_log', existing.id, opts.db)
  const res = db.delete(physioLog).where(eq(physioLog.date, date)).run()
  const ok = (res.changes ?? 0) > 0
  if (ok) commit()
  return ok
}

/**
 * Compute physiological insights (sleep vs retention correlation, exercise timing nudge,
 * caffeine cutoff advice, Yerkes-Dodson arousal zone).
 */
export function getPhysioInsights(
  opts: {
    bedtimeHour?: number
    /** Rows the insights are computed from (default 120). */
    limit?: number
    /** Rows returned as `history`, newest first. Defaults to `limit`; never changes the insights. */
    historyLimit?: number
    db?: LearningHubDB
  } = {},
): PhysioInsightsResult {
  const db = opts.db ?? getDb()
  const bedtimeHour =
    opts.bedtimeHour !== undefined && opts.bedtimeHour >= 0 && opts.bedtimeHour <= 23
      ? opts.bedtimeHour
      : 23

  const analysed = listPhysioLogs({ limit: opts.limit ?? 120, db })
  const history =
    opts.historyLimit !== undefined && opts.historyLimit !== (opts.limit ?? 120)
      ? listPhysioLogs({ limit: opts.historyLimit, db })
      : analysed

  // Join sleep hours with that day's true correct-rate from the review view
  let rateByDay = new Map<string, number>()
  try {
    const reviewRows = db.all<{ day: string; reviews: number; correct: number }>(
      sql`SELECT day, reviews, correct FROM v_daily_reviews`,
    )
    rateByDay = new Map(
      reviewRows.filter((r) => r.reviews > 0).map((r) => [r.day, r.correct / r.reviews]),
    )
  } catch {
    /* view may be absent in partial mock test contexts */
  }

  const sleepRetentionDays: SleepRetentionDay[] = history
    .filter((h) => h.sleepHours != null && rateByDay.has(h.date))
    .map((h) => ({
      sleepHours: h.sleepHours as number,
      correctRate: rateByDay.get(h.date) as number,
    }))

  const latestExercise =
    analysed.find((h) => h.exerciseHoursAfterLearning != null)?.exerciseHoursAfterLearning ?? null
  const latestArousal = analysed.find((h) => h.arousal != null)?.arousal ?? null
  const arousalZone = arousalReading(latestArousal, 'moderate')

  return {
    history,
    insights: {
      sleep: sleepVsRetention(sleepRetentionDays),
      exercise: { hoursAfterLearning: latestExercise, nudge: exerciseNudge(latestExercise) },
      caffeine: { cutoffHour: caffeineCutoffAdvice(bedtimeHour).cutoffHour },
      arousal: {
        value: latestArousal,
        zone: arousalZone.zone,
        advice: arousalZone.advice,
      },
    },
    bedtimeHour,
  }
}

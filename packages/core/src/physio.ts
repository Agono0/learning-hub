/**
 * Physiology → learning correlations. Pure functions over arrays of daily rows
 * (the server joins physio_log with v_daily_reviews and passes the arrays).
 * Small-N honest: insights say "not enough data" instead of overclaiming.
 */

// ─── Log field limits (single source for every entry point) ─────────────────

/**
 * Accepted range for each physio_log value. The web handler, MCP tool and CLI
 * reject values outside these ranges; the repo clamps to them as a last line.
 */
export const PHYSIO_LIMITS = {
  sleepHours: { min: 0, max: 24, int: false },
  sleepQuality: { min: 1, max: 5, int: true },
  exerciseMinutes: { min: 0, max: 600, int: true },
  exerciseHoursAfterLearning: { min: 0, max: 48, int: false },
  caffeineCutoffHour: { min: 0, max: 23, int: true },
  arousal: { min: 1, max: 10, int: true },
} as const

/** Longest note the log accepts, in characters. */
export const PHYSIO_NOTES_MAX_LENGTH = 1000

export type PhysioNumericField = keyof typeof PHYSIO_LIMITS
/** Every field a request may name in its `clear` list. */
export const PHYSIO_FIELDS = [
  'sleepHours',
  'sleepQuality',
  'exerciseMinutes',
  'exerciseHoursAfterLearning',
  'caffeineCutoffHour',
  'arousal',
  'notes',
] as const
export type PhysioField = (typeof PHYSIO_FIELDS)[number]

/** Null when the value is acceptable for the field, else a one-line reason. */
export function physioFieldError(field: PhysioNumericField, value: number): string | null {
  const lim = PHYSIO_LIMITS[field]
  if (!Number.isFinite(value)) return `${field} must be a number`
  if (lim.int && !Number.isInteger(value)) return `${field} must be a whole number`
  if (value < lim.min || value > lim.max) {
    return `${field} must be between ${lim.min} and ${lim.max}`
  }
  return null
}

/** True for a real calendar day written YYYY-MM-DD (2026-02-30 is not). */
export function isRealCalendarDay(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return false
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  if (y < 1 || mo < 1 || mo > 12 || d < 1) return false
  return d <= new Date(Date.UTC(y, mo, 0)).getUTCDate()
}

/**
 * Null when `date` is a real calendar day that is not after `today` (the
 * caller's own local day, YYYY-MM-DD), else a one-line reason.
 */
export function physioDateError(date: string, today: string): string | null {
  if (!isRealCalendarDay(date)) return 'date must be a real YYYY-MM-DD day'
  if (date > today) return 'date cannot be in the future'
  return null
}

// ─── Sleep vs retention ─────────────────────────────────────────────────────

export interface SleepRetentionDay {
  sleepHours: number
  /** fraction correct that day, 0..1 (correct/reviews from v_daily_reviews) */
  correctRate: number
}

/** Sleep-vs-retention comparison result with an honest, data-gated insight. */
export interface SleepRetentionInsight {
  shortSleepMean: number | null // days with < 6h sleep
  restMean: number | null
  /** percentage points (rest − short); positive = short-sleep days are worse */
  deltaPct: number | null
  nShort: number
  nRest: number
  insight: string
}

export const SHORT_SLEEP_MAX_H = 6
/** minimum days per group before we claim anything */
const MIN_GROUP_N = 2
/** percentage-point gap worth telling the user about */
const MEANINGFUL_DELTA_PCT = 3

/** Compare retention on short-sleep vs rested days (small-N honest). */
export function sleepVsRetention(days: SleepRetentionDay[]): SleepRetentionInsight {
  const short = days.filter((d) => d.sleepHours < SHORT_SLEEP_MAX_H)
  const rest = days.filter((d) => d.sleepHours >= SHORT_SLEEP_MAX_H)
  const mean = (arr: SleepRetentionDay[]): number | null =>
    arr.length === 0 ? null : arr.reduce((a, b) => a + b.correctRate, 0) / arr.length

  const shortMean = short.length > 0 ? mean(short) : null
  const restMean = rest.length > 0 ? mean(rest) : null
  const deltaPct = shortMean != null && restMean != null ? (restMean - shortMean) * 100 : null

  let insight: string
  if (short.length < MIN_GROUP_N || rest.length < MIN_GROUP_N) {
    insight = 'Not enough data yet — log sleep and reviews for a week to see the pattern.'
  } else if (deltaPct != null && deltaPct > MEANINGFUL_DELTA_PCT) {
    insight = `Your retention drops ${round1(deltaPct)}% on <${SHORT_SLEEP_MAX_H}h-sleep days.`
  } else if (deltaPct != null && deltaPct < -MEANINGFUL_DELTA_PCT) {
    insight = `Oddly, <${SHORT_SLEEP_MAX_H}h-sleep days show ${round1(-deltaPct)}% HIGHER retention — check your sample before trusting it.`
  } else {
    insight = `No meaningful sleep effect yet (gap ${deltaPct == null ? '—' : round1(Math.abs(deltaPct)) + ' pp'}). Sleep still drives attention and consolidation.`
  }

  return {
    shortSleepMean: shortMean,
    restMean,
    deltaPct,
    nShort: short.length,
    nRest: rest.length,
    insight,
  }
}

function round1(x: number): number {
  return Math.round(x * 10) / 10
}

// ─── Exercise timing ────────────────────────────────────────────────────────

/**
 * van Dongen et al. 2016 (PNAS): aerobic exercise ~4h AFTER learning improved
 * 48h retention (consolidation window). Timing advice, not a gate.
 */
export const EXERCISE_OPTIMAL_HOURS_AFTER = 4

/** Timing feedback for exercise relative to the 4h consolidation window. */
export function exerciseNudge(exerciseHoursAfterLearning: number | null | undefined): string {
  if (exerciseHoursAfterLearning == null || Number.isNaN(exerciseHoursAfterLearning)) {
    return 'No exercise logged yet — a cardio session about 4 hours after learning boosts long-term memory (van Dongen et al., 2016).'
  }
  const h = exerciseHoursAfterLearning
  if (h >= 3 && h <= 5) {
    return 'Perfect timing — exercise ~4h after learning enhances memory consolidation (van Dongen et al., 2016).'
  }
  if (h < 3) {
    return 'Exercise landed early. The consolidation benefit peaks around 4h after learning — try scheduling it later.'
  }
  return 'Exercise landed late. Next time, aim for ~4h after your study block to ride the consolidation window.'
}

// ─── Caffeine cutoff ────────────────────────────────────────────────────────

/** Caffeine half-life ~5-6h; an 8h buffer before bed protects sleep quality. */
export const CAFFEINE_CUTOFF_HOURS_BEFORE_BED = 8

/** Cutoff hour (0-23) plus the rendered advice sentence. */
export interface CaffeineAdvice {
  cutoffHour: number // 0-23
  /**
   * The sentence that makes the hour mean something: the catalog key and the two times it needs,
   * as hours. The caller formats them with the reader's own numerals, so this stays a pure
   * function and the words stay in the catalog.
   */
  advice: { key: 'physiology.log.caffeineAdvice'; cutoffHour: number; bedtimeHour: number }
}

/** Latest caffeine hour for a given bedtime (8h buffer before bed). */
export function caffeineCutoffAdvice(bedtimeHour: number): CaffeineAdvice {
  if (!Number.isInteger(bedtimeHour) || bedtimeHour < 0 || bedtimeHour > 23) {
    throw new RangeError('bedtimeHour must be an integer 0-23')
  }
  const cutoffHour = (((bedtimeHour - CAFFEINE_CUTOFF_HOURS_BEFORE_BED) % 24) + 24) % 24
  return {
    cutoffHour,
    advice: { key: 'physiology.log.caffeineAdvice', cutoffHour, bedtimeHour },
  }
}

// ─── Yerkes-Dodson ──────────────────────────────────────────────────────────

export type TaskDifficulty = 'easy' | 'moderate' | 'hard'
/** Arousal zone relative to the difficulty's optimal band. */
export type ArousalZone = 'understimulated' | 'optimal' | 'overstimulated'

/** Yerkes-Dodson verdict plus a concrete adjustment tip. */
export interface YerkesDodsonResult {
  zone: ArousalZone
  advice: string
}

/** Optimal arousal bands (1-10 self-rating) by task difficulty — the inverted-U. */
const OPTIMAL_BAND: Record<TaskDifficulty, { lo: number; hi: number }> = {
  easy: { lo: 7, hi: 9 },
  moderate: { lo: 5, hi: 7 },
  hard: { lo: 3, hi: 5 },
}

/** Classify a 1-10 arousal rating against the inverted-U band for the difficulty. */
export function yerkesDodsonZone(arousal: number, difficulty: TaskDifficulty): YerkesDodsonResult {
  if (!Number.isFinite(arousal) || arousal < 1 || arousal > 10) {
    throw new RangeError('arousal must be 1-10')
  }
  const band = OPTIMAL_BAND[difficulty]
  if (arousal < band.lo) {
    return {
      zone: 'understimulated',
      advice:
        difficulty === 'hard'
          ? 'Arousal is low for demanding material — do a 2-minute warm-up review or easier cards first to raise engagement.'
          : 'Arousal is low — take a short walk or a harder version of the task to lift engagement.',
    }
  }
  if (arousal > band.hi) {
    return {
      zone: 'overstimulated',
      advice:
        difficulty === 'hard'
          ? 'Too wired for hard material — three 4-7-8 breaths, then start with one small proof step.'
          : 'Arousal is above the sweet spot — breathing or a 5-minute wind-down before this task.',
    }
  }
  return {
    zone: 'optimal',
    advice:
      difficulty === 'hard'
        ? 'Calm and focused — exactly the state hard material needs. Go.'
        : 'Good energy for this difficulty. Start now while the state holds.',
  }
}

/** What the arousal card shows: a zone, or `unrated` when nothing has been logged. */
export interface ArousalReading {
  zone: ArousalZone | 'unrated'
  advice: string
}

/** Text for the arousal card when no rating exists. The app does not assume a middle value. */
export const AROUSAL_UNRATED_ADVICE = 'Log arousal to place yourself on the inverted-U.'

/** `yerkesDodsonZone`, but a missing rating gives `unrated` instead of a made-up one. */
export function arousalReading(
  arousal: number | null | undefined,
  difficulty: TaskDifficulty,
): ArousalReading {
  if (arousal == null) return { zone: 'unrated', advice: AROUSAL_UNRATED_ADVICE }
  return yerkesDodsonZone(arousal, difficulty)
}

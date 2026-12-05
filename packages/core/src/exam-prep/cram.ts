/**
 * Cram mode for the last days before an exam (PLN-124). Pure: no clock, no storage.
 *
 * Cram mode changes the order a plan reads cards in, not what the plan promises. It ranks a card by
 * how much exam-day recall one review buys per minute of study time, keeps the per-day ceiling the
 * normal plan used, and states in one line what cramming cannot do. It is never on by default and is
 * offered only inside a window the learner sets.
 */
import { MS_PER_DAY, type ReadinessCard } from '../readiness/model'
import { DEFAULT_REVIEW_SECONDS } from '../retention-planner/timing'
import { medianOf } from './pace'
import { planExamPrep } from './plan'
import { isSeen } from '../readiness/forecast'
import type { CramSummary, PrepPlan } from './model'

export const CRAM_DEFAULTS = {
  /** Days before the exam in which cram mode is offered. The learner can change it. */
  windowDays: 3,
  /** Farthest window the app accepts, so cram mode stays a last-days mode. */
  maxWindowDays: 14,
} as const

export const CRAM_HONEST_LINE =
  'Cramming can lift how much of what you already studied you recall on the day. It cannot teach you material you never learned, and it is not a predicted grade.'

export type CramWindowReason = 'open' | 'outside-window' | 'expired' | 'invalid'

export interface CramWindow {
  open: boolean
  /** The window in force, after clamping. */
  windowDays: number
  /** Whole days from today to the exam day; null when a date is unusable. */
  daysToExam: number | null
  reason: CramWindowReason
  /** One sentence the screen can show as it stands. */
  message: string
}

const startOfDay = (d: Date): number => Math.floor(d.getTime() / MS_PER_DAY) * MS_PER_DAY

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/** Whether cram mode is offered now, and the sentence that says why or why not (rule 1). */
export function cramWindow(
  now: Date,
  exam: Date,
  windowDays: number = CRAM_DEFAULTS.windowDays,
): CramWindow {
  const wanted = Number.isFinite(windowDays) ? Math.floor(windowDays) : CRAM_DEFAULTS.windowDays
  const window = Math.max(1, Math.min(CRAM_DEFAULTS.maxWindowDays, wanted))
  if (Number.isNaN(now.getTime()) || Number.isNaN(exam.getTime()))
    return {
      open: false,
      windowDays: window,
      daysToExam: null,
      reason: 'invalid',
      message: 'That exam date is not a date, so there is nothing to cram for.',
    }
  if (exam.getTime() <= now.getTime())
    return {
      open: false,
      windowDays: window,
      daysToExam: 0,
      reason: 'expired',
      message: 'The exam has already started, so there is nothing to cram for.',
    }
  const days = Math.round((startOfDay(exam) - startOfDay(now)) / MS_PER_DAY)
  if (days > window)
    return {
      open: false,
      windowDays: window,
      daysToExam: days,
      reason: 'outside-window',
      message: `Cram mode opens ${plural(window, 'day', 'days')} before the exam. The exam is ${plural(days, 'day', 'days')} away, and you can widen the window.`,
    }
  return {
    open: true,
    windowDays: window,
    daysToExam: days,
    reason: 'open',
    message:
      days === 0
        ? 'The exam is today. Cram mode ranks what is left by gain per minute.'
        : `The exam is in ${plural(days, 'day', 'days')}. Cram mode ranks what is left by gain per minute.`,
  }
}

/** One card's measured time: median answer seconds, or null when it has no usable review time. */
export interface CramTiming {
  cardId: number
  medianSeconds: number | null
}

export interface RankedCramCard {
  cardId: number
  gain: number
  seconds: number
  gainPerMinute: number
  /** True when the card had no usable timing and was ranked on the fallback median (rule 3). */
  estimated: boolean
}

export interface CramRanking {
  ranked: RankedCramCard[]
  fallbackSeconds: number
  estimatedCards: number
  measuredCards: number
}

const usableSeconds = (s: number | null): s is number =>
  typeof s === 'number' && Number.isFinite(s) && s > 0

/** Median answer seconds over the cards that have a usable one; null when none does. */
export function overallMedianSeconds(timings: readonly CramTiming[]): number | null {
  const usable = timings.map((t) => t.medianSeconds).filter(usableSeconds)
  return usable.length ? medianOf(usable) : null
}

/** Exam-day gain per minute of study time (rule 2). */
export function gainPerMinute(gain: number, seconds: number): number {
  return seconds > 0 ? (gain * 60) / seconds : 0
}

/** Rank candidates by gain per minute, fastest useful card first, ties by gain then card id. */
export function rankCramCandidates(
  cands: readonly { cardId: number; gain: number; medianSeconds: number | null }[],
): CramRanking {
  const fallback =
    overallMedianSeconds(
      cands.map((c) => ({ cardId: c.cardId, medianSeconds: c.medianSeconds })),
    ) ?? DEFAULT_REVIEW_SECONDS
  let estimatedCards = 0
  const ranked = cands.map((c) => {
    const measured = usableSeconds(c.medianSeconds) && c.medianSeconds !== null
    if (!measured) estimatedCards += 1
    const seconds = measured && c.medianSeconds !== null ? c.medianSeconds : fallback
    return {
      cardId: c.cardId,
      gain: c.gain,
      seconds,
      gainPerMinute: gainPerMinute(c.gain, seconds),
      estimated: !measured,
    }
  })
  ranked.sort((a, b) => b.gainPerMinute - a.gainPerMinute || b.gain - a.gain || a.cardId - b.cardId)
  return {
    ranked,
    fallbackSeconds: fallback,
    estimatedCards,
    measuredCards: ranked.length - estimatedCards,
  }
}

/**
 * The per-card answer times the planner ranks on. Every card gets an entry: a measured median where
 * there is one, the overall median otherwise, so no card is silently ranked on a made-up speed.
 */
export function answerSecondsFor(timings: readonly CramTiming[]): {
  answerSeconds: Record<number, number>
  fallbackSeconds: number
} {
  const answerSeconds: Record<number, number> = {}
  for (const t of timings) {
    if (usableSeconds(t.medianSeconds) && t.medianSeconds !== null)
      answerSeconds[t.cardId] = t.medianSeconds
  }
  return {
    answerSeconds,
    fallbackSeconds: overallMedianSeconds(timings) ?? DEFAULT_REVIEW_SECONDS,
  }
}

export interface CramOptions {
  /** The learner's window in days. Default 3, capped at 14. */
  windowDays?: number
  perDay?: number
  restWeekdays?: readonly number[]
  minGain?: number
  maxReviewsPerCard?: number
  maxCards?: number
  desiredRetention?: number
  weights?: readonly number[] | null
  /** Measured answer times, usually from the review log. Missing cards use the overall median. */
  timing?: readonly CramTiming[]
}

export type CramResult =
  | { ok: true; plan: PrepPlan; window: CramWindow }
  | { ok: false; reason: CramWindowReason; message: string; window: CramWindow }

/** The summary a cram plan carries, so the screen never has to guess how it was ranked. */
export function cramSummary(
  plan: PrepPlan,
  window: CramWindow,
  ranking: { estimatedCards: number; fallbackSeconds: number },
): CramSummary {
  return {
    windowDays: window.windowDays,
    daysToExam: window.daysToExam,
    rankedBy: 'gain-per-minute',
    estimatedCards: ranking.estimatedCards,
    fallbackSeconds: ranking.fallbackSeconds,
    /** The ceiling the plan actually used. Cram mode never raises it (rule 4). */
    perDay: plan.options.perDay,
    honestLine: CRAM_HONEST_LINE,
  }
}

/**
 * Build a cram plan: the same planner, ranked by gain per minute, refused outside the window.
 * Leaving cram mode is just asking for the normal plan again; nothing here writes or undoes a
 * review, so reviews already made stay made (rule 6).
 */
export async function planCramPrep(
  cards: readonly ReadinessCard[],
  now: Date,
  exam: Date,
  targetRecall: number,
  options: CramOptions = {},
): Promise<CramResult> {
  const window = cramWindow(now, exam, options.windowDays)
  if (!window.open) return { ok: false, reason: window.reason, message: window.message, window }

  const timing = options.timing ?? []
  const { answerSeconds, fallbackSeconds } = answerSecondsFor(timing)
  // Every card the plan could rank without a measured time is counted, so the screen can say how
  // much of the ranking is an estimate (rule 3).
  const measured = new Set(Object.keys(answerSeconds).map(Number))
  const estimatedCards = cards.filter(
    (c) => !c.suspended && isSeen(c) && !measured.has(c.id),
  ).length
  const plan = await planExamPrep(cards, now, exam, targetRecall, {
    perDay: options.perDay,
    minGain: options.minGain,
    maxReviewsPerCard: options.maxReviewsPerCard,
    maxCards: options.maxCards,
    restWeekdays: options.restWeekdays,
    desiredRetention: options.desiredRetention,
    weights: options.weights,
    rankBy: 'gainPerMinute',
    answerSeconds,
    answerFallbackSeconds: fallbackSeconds,
  })
  if (!plan)
    return {
      ok: false,
      reason: 'invalid',
      message: 'That exam date is not a date, so there is nothing to cram for.',
      window,
    }
  return {
    ok: true,
    window,
    plan: {
      ...plan,
      mode: 'cram',
      cram: cramSummary(plan, window, { estimatedCards, fallbackSeconds }),
    },
  }
}

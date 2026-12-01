/**
 * Practice studio sessions (spec 42 retrieval and practice studios, spec 43 load and scaffolding).
 *
 * A studio session is one sitting of retrieval practice (free recall, pretest, interference) run under
 * explicit load and scaffolding controls. The controls are the learner's dials; the evaluation turns the
 * attempts of the sitting into one honest next step. Pure logic only: no I/O, no clock, no randomness.
 *
 * Research behind the rules:
 * - Renkl & Atkinson (2003): four-stage example-problem fading. Stage 1 is a full worked example, stage 4 is
 *   a full problem. Fade one stage when the learner is succeeding, step back one when they are not.
 * - Sweller (2010) and Cowan (2001): working memory holds about four chunks, so the load budget is bounded
 *   to 1..9 chunks and defaults to 4.
 * - Kalyuga et al. (2003): expertise reversal. Support that helps a novice slows an expert, so a learner at
 *   expertise 1 or higher is never held on a worked-example stage.
 * - Bjork (1994) desirable difficulty: retrieval that succeeds without help is the signal to fade; retrieval
 *   that fails or leans on hints is the signal to scaffold. A mostly-easy session is not rewarded with more
 *   difficulty at once, so the stage moves one step at a time.
 *
 * Every number the evaluation uses is a named constant below, so a reviewer can change one rule in one place.
 */
import { z } from 'zod'

/** The three retrieval studios this session model covers. */
export const PRACTICE_STUDIOS = ['free-recall', 'pretest', 'interference'] as const
export type PracticeStudio = (typeof PRACTICE_STUDIOS)[number]

/** Renkl-Atkinson fading stage: 1 worked example, 2 completion, 3 mostly-faded, 4 full problem. */
export const scaffoldStageSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
export type ScaffoldStage = z.infer<typeof scaffoldStageSchema>

/** Smallest and largest working-memory budget a learner may set, in chunks (Cowan 2001). */
export const MIN_LOAD_BUDGET = 1
export const MAX_LOAD_BUDGET = 9
export const DEFAULT_LOAD_BUDGET = 4
export const MAX_HINT_BUDGET = 10
export const DEFAULT_HINT_BUDGET = 3

/** Expertise on the same -2..2 scale the scaffolding studio uses. At or above this, support is reversed. */
export const EXPERTISE_REVERSAL_AT = 1

export const practiceControlsSchema = z.object({
  scaffoldStage: scaffoldStageSchema.default(3),
  loadBudget: z
    .number()
    .int()
    .min(MIN_LOAD_BUDGET)
    .max(MAX_LOAD_BUDGET)
    .default(DEFAULT_LOAD_BUDGET),
  hintBudget: z.number().int().min(0).max(MAX_HINT_BUDGET).default(DEFAULT_HINT_BUDGET),
  expertise: z.number().min(-2).max(2).default(0),
  /** Items the learner will see in this sitting. Bounded so a session stays one sitting. */
  itemCount: z.number().int().min(1).max(50).default(8),
})
export type PracticeControls = z.infer<typeof practiceControlsSchema>

/** The controls the studio actually runs with, plus every adjustment it made and why. */
export interface EffectiveControls extends PracticeControls {
  adjustments: string[]
}

/**
 * Apply the rules that override a dial. The learner's request is kept in the stored session; this is what the
 * studio runs. An adjustment is always named so the page can say why a dial moved.
 */
export function resolveControls(input: PracticeControls): EffectiveControls {
  const adjustments: string[] = []
  let scaffoldStage: ScaffoldStage = input.scaffoldStage
  if (input.expertise >= EXPERTISE_REVERSAL_AT && scaffoldStage < 3) {
    scaffoldStage = 3
    adjustments.push(
      'expertise_reversal: worked-example stages are skipped for an experienced learner',
    )
  }
  let itemCount = input.itemCount
  // One new chunk per item on a full problem; the budget caps how many items run before a break.
  const perSitting = input.loadBudget * 2
  if (scaffoldStage === 4 && itemCount > perSitting) {
    itemCount = perSitting
    adjustments.push('load_cap: a full-problem sitting is capped at twice the load budget')
  }
  return { ...input, scaffoldStage, itemCount, adjustments }
}

export const practiceAttemptSchema = z.object({
  itemKey: z.string().min(1).max(200),
  /** 0..1 credit for the retrieval. 1 is a full, unaided recall. */
  score: z.number().min(0).max(1),
  hintsUsed: z.number().int().min(0).max(20).default(0),
  latencyMs: z.number().int().min(0).max(3_600_000),
  /** Optional 0..1 confidence given before the answer, for calibration. */
  confidence: z.number().min(0).max(1).optional(),
})
export type PracticeAttempt = z.infer<typeof practiceAttemptSchema>

export type LoadBand = 'underload' | 'optimal' | 'overload'
export type ScaffoldMove = 'fade' | 'hold' | 'rescaffold'

/** A retrieval at or above this score counts as correct. */
export const CORRECT_AT = 0.7
export const FADE_ACCURACY = 0.85
export const RESCAFFOLD_ACCURACY = 0.5
/** Share of the hint budget above which the learner is leaning on help. */
export const HINT_RELIANCE = 0.5
/** Median latency, relative to the expected seconds per item, that marks overload. */
export const SLOW_RATIO = 2
export const FAST_RATIO = 0.4
/** Expected seconds per item at each stage: a full problem takes longer than reading an example. */
const EXPECTED_SECONDS: Record<ScaffoldStage, number> = { 1: 20, 2: 30, 3: 40, 4: 60 }
/** Fewest attempts before the evaluation will recommend a move. */
export const MIN_ATTEMPTS_FOR_MOVE = 3

export interface PracticeEvaluation {
  attempts: number
  accuracy: number
  meanScore: number
  hintsUsed: number
  hintShare: number
  medianLatencyMs: number
  loadBand: LoadBand
  /** Mean (confidence - score) over attempts that gave a confidence; null when none did. */
  calibrationGap: number | null
  move: ScaffoldMove
  nextStage: ScaffoldStage
  /** Short, plain reasons in the order the rules fired. */
  reasons: string[]
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2
}

function round(n: number, places = 3): number {
  const f = 10 ** places
  return Math.round(n * f) / f
}

/**
 * Evaluate a sitting. With fewer than {@link MIN_ATTEMPTS_FOR_MOVE} attempts the stage is held, because two
 * data points are noise. Overload is judged from errors, hint reliance and slowness together; no single
 * signal moves the learner back a stage on its own except a very low accuracy.
 */
export function evaluatePractice(
  attempts: readonly PracticeAttempt[],
  controls: PracticeControls,
): PracticeEvaluation {
  const effective = resolveControls(controls)
  const stage = effective.scaffoldStage
  const n = attempts.length
  const reasons: string[] = []
  const correct = attempts.filter((a) => a.score >= CORRECT_AT).length
  const accuracy = n === 0 ? 0 : correct / n
  const meanScore = n === 0 ? 0 : attempts.reduce((s, a) => s + a.score, 0) / n
  const hintsUsed = attempts.reduce((s, a) => s + a.hintsUsed, 0)
  const hintShare =
    effective.hintBudget === 0 ? (hintsUsed > 0 ? 1 : 0) : hintsUsed / effective.hintBudget
  const medianLatencyMs = median(attempts.map((a) => a.latencyMs))
  const ratio = medianLatencyMs / 1000 / EXPECTED_SECONDS[stage]
  const confident = attempts.filter((a) => a.confidence !== undefined)
  const calibrationGap =
    confident.length === 0
      ? null
      : round(
          confident.reduce((s, a) => s + ((a.confidence as number) - a.score), 0) /
            confident.length,
        )

  let loadBand: LoadBand = 'optimal'
  if (n > 0) {
    const overloadSignals =
      (accuracy < RESCAFFOLD_ACCURACY ? 1 : 0) +
      (hintShare > 1 ? 1 : 0) +
      (ratio > SLOW_RATIO ? 1 : 0)
    if (overloadSignals >= 2) loadBand = 'overload'
    else if (accuracy >= FADE_ACCURACY && ratio < FAST_RATIO && hintsUsed === 0)
      loadBand = 'underload'
  }

  let move: ScaffoldMove = 'hold'
  if (n < MIN_ATTEMPTS_FOR_MOVE) {
    reasons.push(`too_few_attempts: ${n} of ${MIN_ATTEMPTS_FOR_MOVE} needed before the stage moves`)
  } else if (loadBand === 'overload' || accuracy < RESCAFFOLD_ACCURACY) {
    move = stage > 1 ? 'rescaffold' : 'hold'
    reasons.push(
      loadBand === 'overload'
        ? 'overload: errors, hints or slowness point the same way'
        : `low_accuracy: ${Math.round(accuracy * 100)}% correct is under ${RESCAFFOLD_ACCURACY * 100}%`,
    )
  } else if (accuracy >= FADE_ACCURACY && hintShare <= HINT_RELIANCE) {
    move = stage < 4 ? 'fade' : 'hold'
    reasons.push(`succeeding: ${Math.round(accuracy * 100)}% correct with little help`)
  } else {
    reasons.push('in_range: accuracy and help use are inside the working band')
  }
  if (calibrationGap !== null && calibrationGap > 0.25) {
    reasons.push(
      'overconfident: confidence ran well ahead of recall, so a check by retrieval is worth more than rereading',
    )
  }

  const nextStage = (
    move === 'fade' ? stage + 1 : move === 'rescaffold' ? stage - 1 : stage
  ) as ScaffoldStage
  return {
    attempts: n,
    accuracy: round(accuracy),
    meanScore: round(meanScore),
    hintsUsed,
    hintShare: round(hintShare),
    medianLatencyMs,
    loadBand,
    calibrationGap,
    move,
    nextStage,
    reasons,
  }
}

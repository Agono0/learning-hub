/**
 * SRL session records (spec 46.01 MTC-107).
 *
 * The SRL studio computes a maturity index on the client and then forgets it. This module is the pure
 * half of keeping it: the input a route accepts, the numbers the SERVER derives from it, and the trend
 * over saved sessions. A client sends the three phase scores and one yes/no, never the index, the tier or
 * the goal attainment value, so a stored row can always be re-derived and cannot be forged.
 *
 * Scale: every score here is 0..1, the engine's own scale. `srlEvaluateInputSchema` is 0..10, so
 * `srlEvaluateToUnitScores` is the one documented conversion between the two.
 */
import {
  calculateGoalAttainmentScale,
  calculateSRLMaturityIndex,
  evaluateSRLMaturityTier,
  type SRLSessionMetrics,
  type SrlEvaluateInput,
} from './self-regulated-learning-engine'

const UNIT_MIN = 0
const UNIT_MAX = 1
const CHALLENGE_ID_MAX = 80
const CHALLENGE_ID = /^[A-Za-z0-9_.:-]+$/

/** One validation problem: the field, and what is wrong with it. */
export interface SrlSessionIssue {
  path: (string | number)[]
  message: string
}

/** What a client may send for one finished SRL cycle. */
export interface SrlSessionInput {
  forethoughtScore: number
  volitionalScore: number
  attributionScore: number
  /** The learner's own rating of how the cycle went, 0..1. */
  selfEvaluationScore: number
  /** Whether the causal attribution chosen was the adaptive one for the scenario. */
  accurateAttribution: boolean
  /** A calibrated challenge id from `CALIBRATED_SRL_CHALLENGES`, when the cycle used one. */
  challengeId?: string
}

const UNIT_FIELDS = [
  'forethoughtScore',
  'volitionalScore',
  'attributionScore',
  'selfEvaluationScore',
] as const

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/**
 * Validate one finished cycle. A score is a finite number from 0 to 1; `challengeId` is trimmed
 * before it is measured, so a padded id is stored trimmed rather than rejected.
 */
export function validateSrlSessionInput(
  raw: unknown,
): { data: SrlSessionInput } | { issues: SrlSessionIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: 'Expected an object' }] }
  }
  const issues: SrlSessionIssue[] = []
  const scores: Record<string, number> = {}
  for (const field of UNIT_FIELDS) {
    const value = raw[field]
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      issues.push({ path: [field], message: 'Expected a finite number' })
      continue
    }
    if (value < UNIT_MIN) {
      issues.push({ path: [field], message: `Number must be greater than or equal to ${UNIT_MIN}` })
      continue
    }
    if (value > UNIT_MAX) {
      issues.push({ path: [field], message: `Number must be less than or equal to ${UNIT_MAX}` })
      continue
    }
    scores[field] = value
  }
  if (typeof raw.accurateAttribution !== 'boolean') {
    issues.push({ path: ['accurateAttribution'], message: 'Expected a boolean' })
  }
  let challengeId: string | undefined
  if (raw.challengeId !== undefined) {
    if (typeof raw.challengeId !== 'string') {
      issues.push({ path: ['challengeId'], message: 'Expected a string' })
    } else {
      const trimmed = raw.challengeId.trim()
      if (trimmed.length < 1) {
        issues.push({
          path: ['challengeId'],
          message: 'String must contain at least 1 character(s)',
        })
      } else if (trimmed.length > CHALLENGE_ID_MAX) {
        issues.push({
          path: ['challengeId'],
          message: 'String must contain at most 80 character(s)',
        })
      } else if (!CHALLENGE_ID.test(trimmed)) {
        issues.push({ path: ['challengeId'], message: 'Invalid characters in challenge id' })
      } else {
        challengeId = trimmed
      }
    }
  }
  if (issues.length > 0) return { issues }
  const data: SrlSessionInput = {
    forethoughtScore: scores.forethoughtScore,
    volitionalScore: scores.volitionalScore,
    attributionScore: scores.attributionScore,
    selfEvaluationScore: scores.selfEvaluationScore,
    accurateAttribution: raw.accurateAttribution as boolean,
  }
  if (challengeId !== undefined) data.challengeId = challengeId
  return { data }
}

/**
 * The shape the callers already use. `readJson` asks a schema for `safeParse` and reads `success`,
 * `data` and the issues; `parse` throws. A plain validator satisfies that, so a body schema can stop
 * being zod without the handler changing.
 */
export const srlSessionInputSchema = {
  safeParse(
    raw: unknown,
  ):
    | { success: true; data: SrlSessionInput }
    | { success: false; error: { issues: readonly SrlSessionIssue[] } } {
    const parsed = validateSrlSessionInput(raw)
    if ('issues' in parsed) return { success: false, error: { issues: parsed.issues } }
    return { success: true, data: parsed.data }
  },
  parse(raw: unknown): SrlSessionInput {
    const parsed = validateSrlSessionInput(raw)
    if ('issues' in parsed) {
      const first = parsed.issues[0]
      throw new Error(
        `Invalid SRL session at ${first.path.join('.') || '<root>'}: ${first.message}`,
      )
    }
    return parsed.data
  },
}

/** The values the server derives and stores next to the inputs. */
export interface SrlSessionDerived {
  maturityIndex: number
  tier: SRLSessionMetrics['currentMaturityTier']
  goalAttainment: number
}

export function deriveSrlSession(input: SrlSessionInput): SrlSessionDerived {
  const maturityIndex = calculateSRLMaturityIndex(
    input.forethoughtScore,
    input.volitionalScore,
    input.attributionScore,
  )
  return {
    maturityIndex,
    tier: evaluateSRLMaturityTier(maturityIndex),
    goalAttainment: calculateGoalAttainmentScale(
      input.volitionalScore,
      input.accurateAttribution,
      input.selfEvaluationScore,
    ),
  }
}

/**
 * Converts the 0..10 scores of `srlEvaluateInputSchema` to the engine's 0..1 scale. Reflection maps to
 * attribution and performance to volitional control, the two phases those words name in the engine.
 * Rounds to 4 places so a stored row compares equal after a round trip.
 */
export function srlEvaluateToUnitScores(
  input: SrlEvaluateInput,
): Pick<SrlSessionInput, 'forethoughtScore' | 'volitionalScore' | 'attributionScore'> {
  const to = (n: number) => Math.round((Math.min(10, Math.max(0, n)) / 10) * 10_000) / 10_000
  return {
    forethoughtScore: to(input.forethoughtScore),
    volitionalScore: to(input.performanceScore),
    attributionScore: to(input.reflectionScore),
  }
}

export type SrlTrendDirection = 'insufficient_data' | 'improving' | 'declining' | 'steady'

export interface SrlTrend {
  sessionCount: number
  first: number | null
  latest: number | null
  /** latest minus first, rounded to 2 places; null with fewer than two sessions. */
  change: number | null
  direction: SrlTrendDirection
}

/** A change smaller than this is called steady: the index itself is rounded to 2 places. */
export const SRL_TREND_EPSILON = 0.05

/** Trend of the maturity index over sessions given oldest first. One session is not a trend. */
export function srlTrend(indexesOldestFirst: readonly number[]): SrlTrend {
  const n = indexesOldestFirst.length
  if (n === 0) {
    return {
      sessionCount: 0,
      first: null,
      latest: null,
      change: null,
      direction: 'insufficient_data',
    }
  }
  const first = indexesOldestFirst[0]!
  const latest = indexesOldestFirst[n - 1]!
  if (n < 2) {
    return { sessionCount: n, first, latest, change: null, direction: 'insufficient_data' }
  }
  const change = Math.round((latest - first) * 100) / 100
  const direction: SrlTrendDirection =
    change >= SRL_TREND_EPSILON
      ? 'improving'
      : change <= -SRL_TREND_EPSILON
        ? 'declining'
        : 'steady'
  return { sessionCount: n, first, latest, change, direction }
}

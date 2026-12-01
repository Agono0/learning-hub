/**
 * Metacognitive calibration view (MTC-206).
 *
 * The studio never called `GET /api/cognitive/metacognition`, so a learner only ever saw
 * fixed demo problems and never their own calibration. This module turns the route's
 * payload into what the page shows, and keeps the no-evidence rule in one place: below
 * `METACOGNITION_MIN_TRIALS` there is no score to show, only how short the history is.
 */

/** The part of `GET /api/cognitive/metacognition` the panel reads. */
export interface MetacognitionProfilePayload {
  sampleSize?: number
  metacognitiveCalibrationIndex?: number
  status?: string
  recommendations?: readonly string[]
}

export interface MetacognitionResponsePayload {
  ok?: boolean
  profile?: MetacognitionProfilePayload | null
  crucibleDrillIds?: readonly number[] | null
  sampleSize?: number
}

export interface MetacognitionView {
  /** False when the learner has fewer trials than the engine needs to grade one. */
  hasEvidence: boolean
  statusLabel: string
  indexLabel: string
  sampleLabel: string
  recommendation: string
  tone: 'neutral' | 'warning' | 'good'
}

const STATUS_LABELS: Readonly<Record<string, string>> = {
  no_evidence: 'Not enough history yet',
  expertly_calibrated: 'Well calibrated',
  severe_fluency_illusion: 'Severe fluency illusion',
  mild_overconfidence: 'Mild overconfidence',
  underconfident_impostor: 'Underconfident',
  uncalibrated_guessing: 'Uncalibrated guessing',
}

/** Drill list cap the route promises (MTC-205 rule 2). */
export const CRUCIBLE_DRILL_LIMIT = 10

/**
 * Trial count below which there is no score to show.
 *
 * Defined here rather than imported: the engine's `METACOGNITION_MIN_TRIALS` lives on an
 * unmerged branch (#981), and this branch must compile on `main` alone. The value matches
 * the engine's four, and this panel is the only reader.
 */
export const METACOGNITION_MIN_TRIALS = 4

/**
 * What the panel shows for one response.
 *
 * `sampleSize` is taken from the profile first and the envelope second, because an older
 * payload only carried it at the top level.
 */
export function metacognitionView(
  payload: MetacognitionResponsePayload | null | undefined,
): MetacognitionView {
  const profile = payload?.profile ?? null
  const sampleSize = profile?.sampleSize ?? payload?.sampleSize ?? 0
  const trialsNeeded = Math.max(0, METACOGNITION_MIN_TRIALS - sampleSize)
  const hasEvidence = sampleSize >= METACOGNITION_MIN_TRIALS
  const status = profile?.status ?? 'no_evidence'
  const index = Math.round(profile?.metacognitiveCalibrationIndex ?? 0)
  const recommendation =
    profile?.recommendations?.[0] ??
    'Complete epistemic calibration trials to profile metacognitive monitoring.'

  if (!hasEvidence) {
    return {
      hasEvidence: false,
      statusLabel: STATUS_LABELS.no_evidence!,
      indexLabel: 'No score yet',
      sampleLabel:
        sampleSize === 0
          ? `No calibration trials recorded. ${METACOGNITION_MIN_TRIALS} are needed before a score means anything.`
          : `${sampleSize} of ${METACOGNITION_MIN_TRIALS} trials recorded; ${trialsNeeded} more before a score means anything.`,
      recommendation,
      tone: 'neutral',
    }
  }

  const tone: MetacognitionView['tone'] =
    status === 'expertly_calibrated' ? 'good' : status === 'no_evidence' ? 'neutral' : 'warning'

  return {
    hasEvidence: true,
    statusLabel: STATUS_LABELS[status] ?? status,
    indexLabel: `${index} / 100`,
    sampleLabel: `${sampleSize} calibration trials`,
    recommendation,
    tone,
  }
}

/** Deduped, positive, capped drill ids: the confident-miss cards the route offers. */
export function drillIdsFrom(ids: readonly number[] | null | undefined): number[] {
  const out: number[] = []
  for (const id of ids ?? []) {
    if (!Number.isInteger(id) || id <= 0) continue
    if (out.includes(id)) continue
    out.push(id)
    if (out.length === CRUCIBLE_DRILL_LIMIT) break
  }
  return out
}

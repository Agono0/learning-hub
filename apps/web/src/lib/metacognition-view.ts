import { type MetacognitiveCalibrationProfile } from '@learning-hub/core/metacognition/hypercorrection-engine'

/** Fewest rated reviews before the panel shows a score instead of a not-enough-data state. */
export const MIN_CALIBRATION_SAMPLE = 5

export interface CrucibleDrillPreview {
  id: number
  type: string
}

/** The GET /api/cognitive/metacognition body, as far as the panel reads it. */
export interface MetacognitionResponse {
  ok: boolean
  profile: MetacognitiveCalibrationProfile
  crucibleDrillIds: number[]
  cruciblePreviews: CrucibleDrillPreview[]
  sampleSize: number
}

export type CalibrationViewState =
  | { kind: 'empty'; sampleSize: number; min: number }
  | {
      kind: 'ready'
      profile: MetacognitiveCalibrationProfile
      sampleSize: number
      drill: CrucibleDrillPreview[]
    }

/**
 * Turns the route body into what the panel draws. Below the minimum sample, or when the engine says
 * `no_evidence`, nothing shows a score. The drill list follows `crucibleDrillIds` in order; an id
 * with no preview row (card deleted since) still appears, typed 'unknown', so the count matches.
 */
export function calibrationViewState(
  body: MetacognitionResponse,
  min: number = MIN_CALIBRATION_SAMPLE,
): CalibrationViewState {
  const sampleSize = Number.isFinite(body.sampleSize) ? Math.max(0, body.sampleSize) : 0
  if (sampleSize < min || body.profile.status === 'no_evidence') {
    return { kind: 'empty', sampleSize, min }
  }
  const byId = new Map(body.cruciblePreviews.map((p) => [p.id, p]))
  const drill = body.crucibleDrillIds.map((id) => byId.get(id) ?? { id, type: 'unknown' })
  return { kind: 'ready', profile: body.profile, sampleSize, drill }
}

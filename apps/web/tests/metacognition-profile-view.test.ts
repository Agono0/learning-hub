/**
 * Calibration panel mapping (MTC-206): the route's payload becomes a score only when the
 * history is long enough, and the drill list is deduped, positive and capped.
 */
import { describe, expect, it } from 'vitest'
import {
  CRUCIBLE_DRILL_LIMIT,
  METACOGNITION_MIN_TRIALS,
  drillIdsFrom,
  metacognitionView,
} from '@/lib/metacognition-profile-view'

describe('metacognitionView', () => {
  it('shows no score for an empty history', () => {
    const view = metacognitionView({ ok: true, profile: { sampleSize: 0, status: 'no_evidence' } })
    expect(view.hasEvidence).toBe(false)
    expect(view.indexLabel).toBe('No score yet')
    expect(view.sampleLabel).toContain(String(METACOGNITION_MIN_TRIALS))
  })

  it('shows how many more trials a short history needs', () => {
    const view = metacognitionView({ profile: { sampleSize: 2, status: 'no_evidence' } })
    expect(view.hasEvidence).toBe(false)
    expect(view.sampleLabel).toContain('2 of')
  })

  it('reads sampleSize from the envelope when the profile omits it', () => {
    const view = metacognitionView({ profile: { status: 'mild_overconfidence' }, sampleSize: 9 })
    expect(view.hasEvidence).toBe(true)
  })

  it('shows the index and status once the history is long enough', () => {
    const view = metacognitionView({
      profile: {
        sampleSize: METACOGNITION_MIN_TRIALS,
        status: 'mild_overconfidence',
        metacognitiveCalibrationIndex: 63.4,
        recommendations: ['Practice delayed JOLs.'],
      },
    })
    expect(view.hasEvidence).toBe(true)
    expect(view.indexLabel).toBe('63 / 100')
    expect(view.statusLabel).toBe('Mild overconfidence')
    expect(view.tone).toBe('warning')
    expect(view.recommendation).toBe('Practice delayed JOLs.')
  })

  it('marks a well calibrated profile as good', () => {
    const view = metacognitionView({
      profile: { sampleSize: 20, status: 'expertly_calibrated', metacognitiveCalibrationIndex: 92 },
    })
    expect(view.tone).toBe('good')
  })

  it('survives a null payload', () => {
    const view = metacognitionView(null)
    expect(view.hasEvidence).toBe(false)
    expect(view.recommendation).toContain('calibration trials')
  })
})

describe('drillIdsFrom', () => {
  it('drops invalid and duplicate ids', () => {
    expect(drillIdsFrom([3, 3, 0, -1, 1.5, 7])).toEqual([3, 7])
  })

  it('caps the list at the route limit', () => {
    const ids = Array.from({ length: CRUCIBLE_DRILL_LIMIT + 5 }, (_, i) => i + 1)
    expect(drillIdsFrom(ids)).toHaveLength(CRUCIBLE_DRILL_LIMIT)
  })

  it('returns an empty list for a missing value', () => {
    expect(drillIdsFrom(null)).toEqual([])
    expect(drillIdsFrom(undefined)).toEqual([])
  })
})

import { describe, expect, it } from 'vitest'
import {
  CORRECTION_REASONS,
  certificateAfterCorrection,
  checkCorrection,
  correctionNotice,
  correctionOutcome,
  type MarkCorrection,
} from '../src/grading/corrections'

const correction: MarkCorrection = {
  submissionId: 1,
  oldValue: 16,
  newValue: 12,
  oldReleasedAt: 1,
  reason: 'arithmetic_error',
  note: 'the sum was wrong',
  actorId: 'teacher',
  at: 2,
}

describe('a correction', () => {
  it('needs a reason from the list and a note, and cannot repeat the same value', () => {
    expect(CORRECTION_REASONS).toHaveLength(4)
    expect(
      checkCorrection({ oldValue: 16, newValue: 12, reason: 'because', note: 'x' }),
    ).toMatchObject({
      ok: false,
      code: 'reason_required',
    })
    expect(
      checkCorrection({ oldValue: 16, newValue: 12, reason: 'other', note: '  ' }),
    ).toMatchObject({
      ok: false,
      code: 'note_required',
    })
    expect(
      checkCorrection({ oldValue: 16, newValue: 16, reason: 'other', note: 'same' }),
    ).toMatchObject({
      ok: false,
      code: 'same_value',
    })
    expect(
      checkCorrection({ oldValue: 16, newValue: 12, reason: 'adjudication', note: 'third read' }),
    ).toMatchObject({
      ok: true,
      reason: 'adjudication',
    })
  })

  it('states both values without blame, routes a threshold crossing to the audit and keeps certificates', () => {
    const notice = correctionNotice(correction, { old: '3 Nov 2026', next: '9 Nov 2026' })
    expect(notice).toContain('16 on 3 Nov 2026')
    expect(notice).toContain('12 on 9 Nov 2026')
    expect(notice).toContain('arithmetic error')
    expect(notice.toLowerCase()).not.toContain('teacher')
    const outcome = correctionOutcome({
      oldPercent: 90,
      newPercent: 60,
      threshold: 70,
      correction,
      dates: { old: '3 Nov 2026', next: '9 Nov 2026' },
    })
    expect(outcome).toMatchObject({ route: 'completion_audit', certificate: 'none' })
    expect(certificateAfterCorrection()).toBe('none')
    expect(
      correctionOutcome({
        oldPercent: 60,
        newPercent: 40,
        threshold: 70,
        correction,
        dates: { old: 'a', next: 'b' },
      }).route,
    ).toBe('none')
  })
})

/** Feedback, grade changes and the gradebook export (LMS-095, LMS-096, LMS-097). */
import { describe, expect, it } from 'vitest'
import {
  NOTE_MAX,
  checkFeedback,
  editNeedsChange,
  feedbackVisible,
  markRead,
  releaseConfirmation,
  totalFromPicks,
} from '../src/grading/feedback'
import {
  canRegrade,
  canRequestRegrade,
  certificateUnaffected,
  changeNotice,
  changeRecord,
} from '../src/grading/changes'
import {
  EXPORT_COLUMNS,
  EXPORT_ROW_CAP,
  csvFor,
  csvHeader,
  escapeFormula,
  type ExportRow,
} from '../src/grading/export'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const picks = [
  { criterionId: 'thesis', level: 'good', points: 6 },
  { criterionId: 'evidence', level: 'fair', points: 4 },
]

describe('feedback', () => {
  it('attaches each note to a picked criterion and caps the note', () => {
    expect(checkFeedback({ submissionId: 1, picks, notes: [], overallNote: '' })).toBeNull()
    expect(
      checkFeedback({
        submissionId: 1,
        picks,
        notes: [{ criterionId: 'other', note: 'x' }],
        overallNote: '',
      }),
    ).toEqual({ code: 'orphan_note', criterionId: 'other' })
    expect(
      checkFeedback({
        submissionId: 1,
        picks,
        notes: [{ criterionId: 'thesis', note: 'x'.repeat(NOTE_MAX + 1) }],
        overallNote: '',
      }),
    ).toEqual({ code: 'note_too_long', limit: NOTE_MAX })
    expect(checkFeedback({ submissionId: 1, picks: [], notes: [], overallNote: '' })).toEqual({
      code: 'no_picks',
    })
  })

  it('shows the total with how it was reached, and nothing before the release', () => {
    expect(totalFromPicks(picks)).toEqual({
      total: 10,
      arithmetic: 'thesis good 6 + evidence fair 4 = 10',
    })
    expect(feedbackVisible({ releasedAt: null })).toBe(false)
    expect(feedbackVisible({ releasedAt: NOW })).toBe(true)
    expect(editNeedsChange({ releasedAt: NOW })).toBe(true)
    expect(releaseConfirmation('Ag', 10)).toContain('10')
    expect(markRead({ readAt: null }, NOW)).toEqual({ readAt: NOW })
    expect(markRead({ readAt: NOW }, NOW + 1)).toEqual({ readAt: NOW })
  })
})

describe('changing a grade', () => {
  it('keeps the earlier total, needs a reason and a teacher, and states the change', () => {
    const made = changeRecord({
      submissionId: 1,
      previousTotal: 14,
      newTotal: 16,
      reason: 'second criterion reviewed',
      actorId: 'teacher',
      role: 'assigned_teacher',
      pointsMax: 20,
      now: NOW,
    })
    expect(made.ok).toBe(true)
    expect((made as { change: { previousTotal: number } }).change.previousTotal).toBe(14)
    expect(
      changeRecord({
        submissionId: 1,
        previousTotal: 14,
        newTotal: 14,
        reason: ' ',
        actorId: 'teacher',
        role: 'assigned_teacher',
        pointsMax: 20,
        now: NOW,
      }),
    ).toEqual({ ok: false, error: { code: 'reason_required' } })
    expect(
      changeRecord({
        submissionId: 1,
        previousTotal: 14,
        newTotal: 16,
        reason: 'ok',
        actorId: 'learner',
        role: 'learner',
        pointsMax: 20,
        now: NOW,
      }),
    ).toEqual({ ok: false, error: { code: 'not_a_teacher' } })
    expect(canRegrade('publisher')).toBe(true)
    expect(canRegrade('learner')).toBe(false)
    expect(
      changeNotice({
        submissionId: 1,
        previousTotal: 14,
        newTotal: 16,
        reason: 'r',
        actorId: 't',
        createdAt: NOW,
      }),
    ).toContain('replaced')
    expect(certificateUnaffected(true)).toContain('not changed')
    expect(certificateUnaffected(false)).toBeNull()
    expect(canRequestRegrade([])).toBe(true)
    expect(canRequestRegrade([{ state: 'open' }])).toBe(false)
  })
})

describe('the export', () => {
  const row = (over: Partial<ExportRow> = {}): ExportRow => ({
    learner: 'Ag',
    assignment: 'Essay',
    submittedAt: NOW,
    zone: 'Africa/Cairo',
    late: false,
    total: 16,
    maximum: 20,
    releaseState: 'released',
    ...over,
  })

  it('writes the documented columns exactly and leaves an ungraded total empty', () => {
    expect(csvHeader()).toBe('learner,assignment,submitted_at,late,total,maximum,release_state')
    expect(EXPORT_COLUMNS).toHaveLength(7)
    const out = csvFor([row(), row({ learner: 'Sara', total: null, releaseState: 'not_released' })])
    expect(out.ok).toBe(true)
    const lines = (out as { csv: string }).csv.trim().split('\n')
    expect(lines[0]).toBe(csvHeader())
    expect(lines[2]).toContain('Sara,Essay,')
    expect(lines[2]).toContain(',,20,not released')
    expect(lines[2]).toContain('not released')
    expect(lines[1]).not.toContain('submission text')
  })

  it('prefixes a formula and refuses a course over the cap', () => {
    expect(escapeFormula('=SUM(A1)')).toBe("'=SUM(A1)")
    expect(escapeFormula('Ag')).toBe('Ag')
    const out = csvFor([row({ learner: '=cmd' })])
    expect((out as { csv: string }).csv).toContain("'=cmd")
    const big = Array.from({ length: EXPORT_ROW_CAP + 1 }, () => row())
    expect(csvFor(big)).toEqual({
      ok: false,
      error: { code: 'too_many_rows', cap: EXPORT_ROW_CAP },
    })
  })
})

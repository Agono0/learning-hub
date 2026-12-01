import { describe, expect, it } from 'vitest'
import {
  buildResultRecord,
  examDayTimeline,
  RESULT_SCORE_MAX_LENGTH,
  validateResultRecord,
} from '../src/exam-prep/exam-day'

const base = {
  startInstant: '2026-12-05T09:00:00+02:00',
  zone: 'Africa/Cairo',
  now: '2026-12-05T07:00:00+02:00',
}

describe('the exam-day timeline (ARE-083)', () => {
  it('computes the arrival reminder from the stored instant', () => {
    const day = examDayTimeline(base)
    expect(day.arrivalInstant).toBe('2026-12-05T06:30:00.000Z')
    expect(day.zone).toBe('Africa/Cairo')
  })

  it('honours a chosen arrival lead and clamps a nonsense one', () => {
    expect(examDayTimeline({ ...base, arrivalLeadMinutes: 45 }).arrivalInstant).toBe(
      '2026-12-05T06:15:00.000Z',
    )
    expect(examDayTimeline({ ...base, arrivalLeadMinutes: -5 }).arrivalInstant).toBe(
      '2026-12-05T07:00:00.000Z',
    )
  })

  it('switches to the post-exam state at the start instant, not at midnight', () => {
    expect(examDayTimeline({ ...base, now: '2026-12-05T08:59:00+02:00' }).state).toBe('upcoming')
    expect(examDayTimeline({ ...base, now: '2026-12-05T09:00:00+02:00' }).state).toBe('post-exam')
    expect(examDayTimeline({ ...base, now: '2026-12-05T23:00:00+02:00' }).state).toBe('post-exam')
  })

  it('offers to record the result only once the exam has started', () => {
    expect(examDayTimeline(base).offerRecordResult).toBe(false)
    expect(examDayTimeline({ ...base, now: '2026-12-05T12:00:00+02:00' }).offerRecordResult).toBe(
      true,
    )
  })

  it('shows the materials note as written, and nothing for a blank one', () => {
    expect(
      examDayTimeline({ ...base, materialsNote: 'Calculator and ID only.' }).materialsNote,
    ).toBe('Calculator and ID only.')
    expect(examDayTimeline({ ...base, materialsNote: '   ' }).materialsNote).toBeNull()
    expect(examDayTimeline(base).materialsNote).toBeNull()
  })

  it('reports whether a plan exists for the final-day state', () => {
    expect(examDayTimeline({ ...base, hasPrepPlan: true }).planFinalDay).toBe(true)
    expect(examDayTimeline(base).planFinalDay).toBe(false)
  })
})

describe('result recording for an external exam (ARE-084)', () => {
  const started = '2026-12-05T09:00:00+02:00'

  it('accepts a score, a pass state, or both', () => {
    expect(
      buildResultRecord({
        examDateId: 'd1',
        scoreText: '78%',
        recordedAt: '2026-12-05T12:00:00+02:00',
        startInstant: started,
      }),
    ).toMatchObject({ scoreText: '78%', passed: null })
    expect(
      buildResultRecord({
        examDateId: 'd1',
        passed: true,
        recordedAt: '2026-12-05T12:00:00+02:00',
        startInstant: started,
      }),
    ).toMatchObject({ scoreText: null, passed: true })
  })

  it('refuses an empty record, and a result recorded before the exam began', () => {
    expect(
      validateResultRecord({
        examDateId: 'd1',
        recordedAt: '2026-12-05T12:00:00+02:00',
        startInstant: started,
      }),
    ).toContain('nothing_recorded')
    expect(
      validateResultRecord({
        examDateId: 'd1',
        scoreText: '78%',
        recordedAt: '2026-12-05T08:00:00+02:00',
        startInstant: started,
      }),
    ).toContain('not_started')
  })

  it('keeps the record private by default and labels it one data point', () => {
    const record = buildResultRecord({
      examDateId: 'd1',
      scoreText: '78%',
      recordedAt: '2026-12-05T12:00:00+02:00',
      startInstant: started,
    })
    expect(record).toMatchObject({ shared: false, calibrationIsSinglePoint: true })
    expect(
      buildResultRecord({
        examDateId: 'd1',
        scoreText: '78%',
        recordedAt: '2026-12-05T12:00:00+02:00',
        startInstant: started,
        shared: true,
      })?.shared,
    ).toBe(true)
  })

  it('caps a runaway score note', () => {
    expect(
      validateResultRecord({
        examDateId: 'd1',
        scoreText: 'x'.repeat(RESULT_SCORE_MAX_LENGTH + 1),
        recordedAt: '2026-12-05T12:00:00+02:00',
        startInstant: started,
      }),
    ).toContain('score_text_too_long')
  })
})

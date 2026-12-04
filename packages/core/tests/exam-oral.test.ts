/**
 * Oral answers (spec 24/15 ARE-174, ARE-175, ARE-178, ARE-181).
 *
 * What these hold: an answer is a recording reference or text and never the
 * audio, the recorder's four states, the recitation match whose null is
 * could-not-score rather than zero, the retention rules including delete-after-
 * grading keeping the grade, and the summary that keeps practice out of a
 * teacher's average.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_RETENTION,
  MAX_TRANSCRIPT_CHARS,
  isOralSection,
  isPracticeConfig,
  mediaDeletionPlan,
  normalizeRetention,
  oralAnswer,
  oralSectionIds,
  oralSummary,
  oralSurfaceState,
  recitationResult,
  retentionLabel,
  showsPrompt,
  speaksPrompt,
  type ExamProfileConfig,
} from '../src/exam-profiles'

const config: ExamProfileConfig = {
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [],
  },
  sections: [
    {
      id: 'speaking',
      nameEn: 'Speaking',
      nameAr: 'التحدث',
      count: 2,
      minutes: 10,
      mix: [{ type: 'typed', weight: 1 }],
      lockOnLeave: false,
      answerMode: 'oral',
    },
    {
      id: 'reading',
      nameEn: 'Reading',
      nameAr: 'القراءة',
      count: 4,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
}

describe('an oral answer is a reference, never the audio (ARE-178 rule 3)', () => {
  it('accepts a recording with a local reference and its transcript', () => {
    const result = oralAnswer({
      cardId: 7,
      sectionId: 'speaking',
      kind: 'recording',
      transcript: '  the answer  ',
      mediaRef: 'oral/12/7',
      durationMs: 41_500,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.answer.transcript).toBe('the answer')
    expect(result.answer.mediaRef).toBe('oral/12/7')
    expect(result.answer.durationMs).toBe(41_500)
    expect(result.answer.retention).toEqual(DEFAULT_RETENTION)
  })

  it('refuses a recording with no reference: a row that plays nothing is not an answer', () => {
    expect(
      oralAnswer({ cardId: 7, sectionId: 'speaking', kind: 'recording', transcript: 'said it' }),
    ).toEqual({ ok: false, code: 'recording_without_media' })
  })

  it('refuses an empty answer, a bad question and a transcript that is too long', () => {
    expect(oralAnswer({ cardId: 7, sectionId: 'speaking', kind: 'typed' })).toEqual({
      ok: false,
      code: 'empty',
    })
    expect(
      oralAnswer({ cardId: 0, sectionId: 'speaking', kind: 'typed', transcript: 'x' }),
    ).toEqual({
      ok: false,
      code: 'card_invalid',
    })
    expect(
      oralAnswer({
        cardId: 7,
        sectionId: '  ',
        kind: 'typed',
        transcript: 'x',
      }),
    ).toEqual({ ok: false, code: 'section_missing' })
    expect(
      oralAnswer({
        cardId: 7,
        sectionId: 'speaking',
        kind: 'typed',
        transcript: 'x'.repeat(MAX_TRANSCRIPT_CHARS + 1),
      }),
    ).toEqual({ ok: false, code: 'transcript_too_long' })
  })

  it('keeps a typed answer, which is the fallback when speech is missing (ARE-174 rule 3)', () => {
    const result = oralAnswer({
      cardId: 7,
      sectionId: 'speaking',
      kind: 'typed',
      transcript: 'written instead',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.answer.kind).toBe('typed')
    expect(result.answer.mediaRef).toBeNull()
  })
})

describe('the recorder’s states (ARE-174 rules 2 and 4)', () => {
  it('says unavailable when the browser has no speech, and typed once text exists', () => {
    expect(
      oralSurfaceState({
        speechAvailable: false,
        recording: false,
        hasTake: false,
        hasTranscript: false,
      }),
    ).toBe('unavailable')
    expect(
      oralSurfaceState({
        speechAvailable: false,
        recording: false,
        hasTake: false,
        hasTranscript: true,
      }),
    ).toBe('typed')
  })

  it('never reports recording before the learner starts, and never auto-stops', () => {
    expect(
      oralSurfaceState({
        speechAvailable: true,
        recording: false,
        hasTake: false,
        hasTranscript: false,
      }),
    ).toBe('idle')
    expect(
      oralSurfaceState({
        speechAvailable: true,
        recording: true,
        hasTake: false,
        hasTranscript: false,
      }),
    ).toBe('recording')
    expect(
      oralSurfaceState({
        speechAvailable: true,
        recording: false,
        hasTake: true,
        hasTranscript: false,
      }),
    ).toBe('recorded')
  })

  it('speaks or shows the question by the session’s own choice', () => {
    expect(speaksPrompt('spoken', true)).toBe(true)
    expect(speaksPrompt('shown', true)).toBe(false)
    expect(speaksPrompt('both', true)).toBe(true)
    expect(speaksPrompt('spoken', false)).toBe(false)
    expect(showsPrompt('shown')).toBe(true)
    expect(showsPrompt('spoken')).toBe(false)
  })
})

describe('recitation scoring (ARE-175)', () => {
  it('labels a match as an estimate', () => {
    const result = recitationResult('الحمد لله', 'الحمد لله', () => 100)
    expect(result).toEqual({ scored: true, percent: 100, label: 'estimate' })
  })

  it('shows a null match as could-not-score, never as zero (ARE-175 rule 3)', () => {
    const result = recitationResult('الحمد لله', '', () => null)
    expect(result).toEqual({ scored: false, percent: null, label: 'could_not_score' })
  })

  it('keeps a real zero as a zero', () => {
    expect(recitationResult('abc', 'xyz', () => 0)).toEqual({
      scored: true,
      percent: 0,
      label: 'estimate',
    })
  })

  it('has nothing to score against an empty target', () => {
    expect(recitationResult('   ', 'said something', () => 80)).toEqual({
      scored: false,
      percent: null,
      label: 'could_not_score',
    })
  })
})

describe('retention (ARE-178)', () => {
  it('falls back to keep for anything it does not understand', () => {
    expect(normalizeRetention({ kind: 'forever' })).toEqual(DEFAULT_RETENTION)
    expect(normalizeRetention({ kind: 'days', days: 0 })).toEqual(DEFAULT_RETENTION)
    expect(normalizeRetention(null)).toEqual(DEFAULT_RETENTION)
    expect(normalizeRetention({ kind: 'days', days: 30 })).toEqual({ kind: 'days', days: 30 })
  })

  it('names the retention for the recording screen', () => {
    expect(retentionLabel({ kind: 'keep' }).key).toBe('exam.oral.retention.keep')
    expect(retentionLabel({ kind: 'days', days: 14 })).toEqual({
      key: 'exam.oral.retention.days',
      params: { days: 14 },
    })
  })

  it('deletes after grading only once a grade exists, and keeps the grade', () => {
    const base = { recordedAtMs: 1_000, nowMs: 2_000 }
    expect(
      mediaDeletionPlan({ ...base, retention: { kind: 'after_grading' }, gradedAtMs: null }),
    ).toEqual({ deleteMedia: false, reason: 'kept' })
    expect(
      mediaDeletionPlan({ ...base, retention: { kind: 'after_grading' }, gradedAtMs: 1_500 }),
    ).toEqual({ deleteMedia: true, reason: 'after_grading' })
  })

  it('deletes on its own period, and never twice', () => {
    const retention = { kind: 'days' as const, days: 7 }
    expect(
      mediaDeletionPlan({ retention, recordedAtMs: 0, gradedAtMs: null, nowMs: 6 * 86_400_000 }),
    ).toEqual({ deleteMedia: false, reason: 'kept' })
    expect(
      mediaDeletionPlan({ retention, recordedAtMs: 0, gradedAtMs: null, nowMs: 7 * 86_400_000 }),
    ).toEqual({ deleteMedia: true, reason: 'expired' })
    expect(
      mediaDeletionPlan({
        retention,
        recordedAtMs: 0,
        gradedAtMs: null,
        nowMs: 9 * 86_400_000,
        mediaDeletedAt: '2026-12-01T00:00:00.000Z',
      }),
    ).toEqual({ deleteMedia: false, reason: 'already_deleted' })
    expect(
      mediaDeletionPlan({
        retention: { kind: 'keep' },
        recordedAtMs: 0,
        gradedAtMs: 1,
        nowMs: 1e12,
      }),
    ).toEqual({ deleteMedia: false, reason: 'kept' })
  })
})

describe('the oral summary a review reads (ARE-177 rule 3, ARE-181)', () => {
  const rows = [
    {
      cardId: 1,
      kind: 'recording',
      transcript: 'one',
      mediaRef: 'oral/1/1',
      mark: { fraction: 0.8, missing: [] },
      practice: false,
    },
    {
      cardId: 2,
      kind: 'typed',
      transcript: '',
      mediaRef: null,
      mark: { fraction: 0.4, missing: ['clarity'] },
      practice: false,
    },
    {
      cardId: 3,
      kind: 'recording',
      transcript: 'three',
      mediaRef: 'oral/1/3',
      mark: { fraction: 1, missing: [] },
      practice: true,
    },
  ]

  it('counts answers, marks and the ones still waiting for a person', () => {
    const summary = oralSummary(rows)
    expect(summary.answers).toBe(3)
    expect(summary.recorded).toBe(2)
    expect(summary.transcribed).toBe(2)
    expect(summary.marked).toBe(2)
    expect(summary.awaitingMark).toBe(1)
    expect(summary.practice).toBe(1)
  })

  it('keeps practice answers out of the average', () => {
    // 0.8 is the only marked, non-practice fraction: the 1.0 belongs to practice.
    expect(oralSummary(rows).averageFraction).toBeCloseTo(0.8, 10)
  })

  it('states an empty average rather than zero when nothing is marked', () => {
    expect(
      oralSummary([
        { cardId: 1, kind: 'typed', transcript: 'x', mediaRef: null, mark: null, practice: false },
      ]).averageFraction,
    ).toBeNull()
  })
})

describe('which sections are oral (ARE-174)', () => {
  it('reads the section’s own answer mode, and defaults to written', () => {
    expect(oralSectionIds(config)).toEqual(['speaking'])
    expect(isOralSection(config, 'speaking')).toBe(true)
    expect(isOralSection(config, 'reading')).toBe(false)
    expect(isOralSection(config, 'missing')).toBe(false)
    expect(oralSectionIds(null)).toEqual([])
  })

  it('treats a drill as practice', () => {
    expect(isPracticeConfig(config)).toBe(false)
    expect(
      isPracticeConfig({
        ...config,
        drill: { sectionId: 'reading', fromAttemptId: 3 },
      }),
    ).toBe(true)
  })
})

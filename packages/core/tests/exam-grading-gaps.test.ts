/**
 * Spec 24.4 grading gaps: results visibility (ARE-055), the attempt audit log (ARE-058), answer keys
 * (ARE-056) and oral reading (ARE-052). Arabic strings here are real Arabic, including a shadda and a
 * tatweel, because a label that only survives transliteration is not a label a learner can read.
 */
import { describe, expect, it } from 'vitest'
import {
  appendEvent,
  attemptTimeline,
  deleteAttemptLog,
  savedBeforeCutoff,
  type AttemptEvent,
  type LoggedAttempt,
} from '../src/exam-sim/audit-log'
import {
  assemblyRefusal,
  keyEditConsequence,
  keyGaps,
  keyReviewRows,
  type KeyedQuestion,
} from '../src/exam-sim/key-review'
import {
  questionScoreFromRubric,
  rubricScorer,
  speechScoring,
  validateRubricScores,
  type RubricRow,
} from '../src/exam-sim/oral-reading'
import {
  releaseVerdict,
  resultFetchStatus,
  teacherRelease,
  type ExamAttemptState,
  type ReleaseConfig,
} from '../src/exam-sim/visibility'

const T0 = Date.UTC(2026, 11, 1, 9, 0, 0)
const MINUTE = 60_000

describe('ARE-055 results visibility timing', () => {
  const running: ExamAttemptState = { finishedAt: null, sectionsFinished: 1, sectionsTotal: 3 }
  const finished: ExamAttemptState = {
    finishedAt: T0 + 30 * MINUTE,
    sectionsFinished: 3,
    sectionsTotal: 3,
  }

  it('shows results immediately by default', () => {
    expect(releaseVerdict({ release: 'immediate' }, running, T0)).toEqual({
      visible: true,
      reason: 'immediate',
    })
  })

  it('holds results until every section finishes, and names the rule', () => {
    const held = releaseVerdict({ release: 'on_finish_all' }, running, T0)
    expect(held).toEqual({ visible: false, reason: 'pending_finish' })
    const mid = releaseVerdict(
      { release: 'on_finish_all' },
      { ...finished, sectionsFinished: 2 },
      T0,
    )
    expect(mid).toEqual({ visible: false, reason: 'pending_sections' })
    expect(releaseVerdict({ release: 'on_finish_all' }, finished, T0 + 40 * MINUTE)).toEqual({
      visible: true,
      reason: 'all_sections_finished',
    })
  })

  it('holds results until the release date, then opens them', () => {
    const config: ReleaseConfig = { release: 'at_date', releaseAt: T0 + 24 * 60 * MINUTE }
    expect(releaseVerdict(config, finished, T0)).toEqual({
      visible: false,
      reason: 'pending_date',
      releaseAt: config.releaseAt,
    })
    expect(releaseVerdict(config, finished, config.releaseAt!)).toEqual({
      visible: true,
      reason: 'release_date_passed',
    })
  })

  it('refuses the fetch rather than hiding a button', () => {
    const held = releaseVerdict({ release: 'on_finish_all' }, running, T0)
    expect(resultFetchStatus(held)).toEqual({ status: 403, pendingReason: 'pending_finish' })
    expect(resultFetchStatus(releaseVerdict({ release: 'immediate' }, running, T0))).toEqual({
      status: 200,
      pendingReason: null,
    })
  })

  it('lets a teacher release early and records who did it', () => {
    const released = releaseVerdict(
      { release: 'at_date', releaseAt: T0 + MINUTE },
      finished,
      T0,
      T0,
    )
    expect(released).toEqual({ visible: true, reason: 'teacher_released' })
    expect(teacherRelease('attempt-1', 'teacher-9', T0)).toEqual({
      attemptId: 'attempt-1',
      kind: 'teacher_release',
      actor: 'teacher-9',
      at: T0,
    })
  })
})

describe('ARE-058 grading audit log', () => {
  const event = (kind: AttemptEvent['kind'], at: number, detail?: string): AttemptEvent => ({
    attemptId: 'attempt-1',
    kind,
    at,
    actor: kind === 'expiry' ? 'scheduler' : 'learner-7',
    ...(detail ? { detail } : {}),
  })

  it('appends without mutating the earlier log', () => {
    const start: LoggedAttempt = { events: [event('start', T0)] }
    const next = appendEvent(start, event('save', T0 + MINUTE, 'q1'))
    expect(start.events).toHaveLength(1)
    expect(next.events).toHaveLength(2)
  })

  it('refuses an event with no author', () => {
    expect(() =>
      appendEvent({ events: [] }, { attemptId: 'a', kind: 'save', at: T0, actor: '  ' }),
    ).toThrow('actor')
  })

  it('decides a disputed cutoff from the log alone', () => {
    const cutoff = T0 + 10 * MINUTE
    const late: LoggedAttempt = {
      events: [event('start', T0), event('save', cutoff + 1, 'q2'), event('expiry', cutoff + 1)],
    }
    expect(savedBeforeCutoff(late, cutoff, 'q2')).toEqual({
      savedBefore: false,
      lastSaveAt: cutoff + 1,
      cutoffAt: cutoff,
    })
    const inTime: LoggedAttempt = {
      events: [event('start', T0), event('save', cutoff - 1, 'q2'), event('expiry', cutoff)],
    }
    expect(savedBeforeCutoff(inTime, cutoff, 'q2').savedBefore).toBe(true)
  })

  it('reads in server time order and dies with its attempt', () => {
    const log: LoggedAttempt = {
      events: [event('submit', T0 + 5 * MINUTE), event('start', T0), event('save', T0 + MINUTE)],
    }
    expect(attemptTimeline(log).map((e) => e.kind)).toEqual(['start', 'save', 'submit'])
    expect(deleteAttemptLog('attempt-1', log).events).toEqual([])
  })
})

describe('ARE-056 answer keys', () => {
  const questions: KeyedQuestion[] = [
    { id: 'q1', type: 'typed', hasKey: true, accepted: ['مُحَمَّد', 'محمد'] },
    { id: 'q2', type: 'choice', hasKey: false },
    { id: 'q3', type: 'oral_reading', hasKey: false },
  ]

  it('names the keyless questions and ignores the self-scored type', () => {
    expect(keyGaps(questions)).toEqual(['q2'])
  })

  it('refuses assembly with the question named', () => {
    expect(assemblyRefusal(questions)).toEqual({
      ok: false,
      reason: 'keyless_question',
      questionId: 'q2',
    })
    expect(assemblyRefusal([questions[0]!, questions[2]!])).toEqual({ ok: true })
  })

  it('flags a typed key with no accepted alternative as suspicious, not wrong', () => {
    const rows = keyReviewRows(questions)
    expect(rows[0]).toEqual({
      id: 'q1',
      type: 'typed',
      display: 'مُحَمَّد | محمد',
      suspicious: false,
    })
    expect(
      keyReviewRows([{ id: 'q4', type: 'typed', hasKey: true, accepted: [] }])[0]!.suspicious,
    ).toBe(true)
  })

  it('offers the regrade only when attempts exist', () => {
    expect(keyEditConsequence(0)).toEqual({ offersRegrade: false, bumpsVersion: true })
    expect(keyEditConsequence(3)).toEqual({ offersRegrade: true, bumpsVersion: true })
  })
})

describe('ARE-052 oral reading', () => {
  const rows: RubricRow[] = [
    { id: 'fluency', labelEn: 'Fluency', labelAr: 'الطلاقة', maxScore: 4 },
    { id: 'tajweed', labelEn: 'Tajweed', labelAr: 'التجويد', maxScore: 4 },
    { id: 'pronunciation', labelEn: 'Pronunciation', labelAr: 'النُّطق', maxScore: 2 },
  ]

  it('scores the mean of the rubric rows, rounded once', () => {
    const score = questionScoreFromRubric(rows, [
      { rowId: 'fluency', score: 3 },
      { rowId: 'tajweed', score: 4 },
      { rowId: 'pronunciation', score: 1 },
    ])
    expect(score).toEqual({ fraction: 0.8, points: 8, totalPoints: 10 })
  })

  it('refuses a missing row, an unknown row and a score over its ceiling', () => {
    expect(validateRubricScores(rows, [{ rowId: 'fluency', score: 1 }])).toEqual({
      ok: false,
      reason: 'missing_row',
      rowId: 'tajweed',
    })
    expect(
      validateRubricScores(rows, [
        { rowId: 'fluency', score: 1 },
        { rowId: 'tajweed', score: 1 },
        { rowId: 'pronunciation', score: 1 },
        { rowId: 'elsewhere', score: 1 },
      ]),
    ).toEqual({ ok: false, reason: 'unknown_row', rowId: 'elsewhere' })
    expect(
      validateRubricScores(rows, [
        { rowId: 'fluency', score: 5 },
        { rowId: 'tajweed', score: 1 },
        { rowId: 'pronunciation', score: 1 },
      ]),
    ).toEqual({ ok: false, reason: 'out_of_range', rowId: 'fluency' })
  })

  it('keeps automatic speech scoring out of v1', () => {
    expect(speechScoring()).toEqual({ available: false, reason: 'scope_cut_v1' })
  })

  it('scores a shared attempt as the teacher and a private one as the learner', () => {
    expect(rubricScorer(true)).toEqual({ scorer: 'teacher' })
    expect(rubricScorer(false)).toEqual({ scorer: 'learner' })
  })
})

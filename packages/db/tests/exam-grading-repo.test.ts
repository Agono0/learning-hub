/**
 * Exam grading lifecycle (spec 24/04 ARE-040, ARE-053, ARE-054, ARE-058). Runs
 * on a real SQLite file so the attempt columns, the result versions, the
 * override rows and the attempt log are exercised together.
 *
 * The cases that matter: a finished attempt cannot be graded twice, a regrade
 * writes a new version while the old one stays readable, an override without a
 * reason is refused, and the log alone can settle what happened and when.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'

const profileDraft = (): ExamProfileDraft => ({
  nameEn: 'Grading paper',
  nameAr: 'ورقة تصحيح',
  regionTag: 'any',
  language: 'ar',
  sourceNote: '',
  config: {
    timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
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
        id: 'core',
        nameEn: 'Core',
        nameAr: 'أساسي',
        count: 1,
        minutes: null,
        mix: [{ type: 'choice', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
})

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'examgrading-')), 'db.sqlite') })
  const profiles = await import('../src/repos/exam-profiles')
  const profile = profiles.createExamProfile(profileDraft(), { db, workspaceId: 'local' })
  const { examAttempts } = await import('../src/schema')
  const grading = await import('../src/repos/exam-grading')
  const attempt = db
    .insert(examAttempts)
    .values({
      profileId: profile.id,
      profileVersion: profile.version,
      configSnapshot: profileDraft().config as never,
      paper: { sections: [] } as never,
      answers: [],
      status: 'submitted',
      startedAt: '2026-12-01T08:00:00.000Z',
      endsAt: '2026-12-01T09:00:00.000Z',
      submittedAt: '2026-12-01T08:55:00.000Z',
      gradingState: 'submitted',
    })
    .returning()
    .get()
  return { db, attempt, grading }
}

const score = (final: number) => ({ gross: final, deductions: 0, final })
const questions = [{ stableId: 'q1', answered: true, correctParts: 1, totalParts: 1 }]

describe('grading lifecycle (ARE-040)', () => {
  it('starts a run and writes version 1 on finish', async () => {
    const { attempt, grading } = await setup()
    expect(grading.gradingStateOf(attempt.id)).toBe('submitted')
    expect(grading.startGrading(attempt.id)).toBe('grading')
    const done = grading.finishGrading(attempt.id, { score: score(1), questions })
    expect(done.version).toBe(1)
    expect(grading.gradingStateOf(attempt.id)).toBe('graded')
    const versions = grading.listResultVersions(attempt.id)
    expect(versions).toHaveLength(1)
    expect(versions[0]?.reason).toBe('initial')
    expect(grading.currentResultVersion(attempt.id)?.version).toBe(1)
  })

  it('refuses to finish a run that never started', async () => {
    const { attempt, grading } = await setup()
    expect(() => grading.finishGrading(attempt.id, { score: score(1), questions })).toThrow(
      'grading cannot finish from submitted',
    )
  })

  it('keeps a failed run retryable and records why it failed', async () => {
    const { attempt, grading } = await setup()
    grading.startGrading(attempt.id)
    expect(grading.failGrading(attempt.id, 'grader exploded')).toBe('grading_failed')
    expect(grading.gradingStateOf(attempt.id)).toBe('grading_failed')
    expect(grading.startGrading(attempt.id)).toBe('grading')
    const done = grading.finishGrading(attempt.id, { score: score(1), questions })
    expect(done.version).toBe(1)
  })

  it('refuses to grade an attempt twice', async () => {
    const { attempt, grading } = await setup()
    grading.startGrading(attempt.id)
    grading.finishGrading(attempt.id, { score: score(1), questions })
    expect(() => grading.startGrading(attempt.id)).toThrow('grading cannot start from graded')
  })
})

describe('regrade (ARE-053)', () => {
  it('writes a new version and leaves the old one readable', async () => {
    const { attempt, grading } = await setup()
    grading.startGrading(attempt.id)
    grading.finishGrading(attempt.id, { score: score(1), questions })
    const regraded = grading.finishGrading(attempt.id, {
      score: score(2),
      questions,
      reason: 'answer_key_corrected',
      note: grading.noteForRegrade(score(1), score(2)),
    })
    expect(regraded.version).toBe(2)
    const versions = grading.listResultVersions(attempt.id)
    expect(versions.map((v) => v.version)).toEqual([1, 2])
    expect(versions[0]?.reason).toBe('initial')
    expect(versions[1]?.reason).toBe('answer_key_corrected')
    expect(versions[1]?.note).toBe('Score updated after an answer key correction: 1 to 2.')
    expect(grading.currentResultVersion(attempt.id)?.version).toBe(2)
  })
})

describe('teacher override (ARE-054)', () => {
  it('requires a reason', async () => {
    const { attempt, grading } = await setup()
    grading.startGrading(attempt.id)
    grading.finishGrading(attempt.id, { score: score(1), questions })
    expect(() =>
      grading.overrideQuestion(attempt.id, {
        stableId: 'q1',
        credit: 'correct',
        reason: '   ',
        score: score(1),
        questions,
      }),
    ).toThrow('reason is required')
  })

  it('writes a version, the override row and a log line', async () => {
    const { attempt, grading } = await setup()
    grading.startGrading(attempt.id)
    grading.finishGrading(attempt.id, { score: score(0), questions })
    const result = grading.overrideQuestion(attempt.id, {
      stableId: 'q1',
      credit: 0.5,
      reason: 'half credit for the method',
      score: score(0.5),
      questions: [
        {
          stableId: 'q1',
          answered: true,
          correctParts: 1,
          totalParts: 1,
          overridden: true,
          overrideCredit: 0.5,
        },
      ],
    })
    expect(result.version).toBe(2)
    const overrides = grading.listOverrides(attempt.id)
    expect(overrides).toHaveLength(1)
    expect(overrides[0]).toMatchObject({
      stableId: 'q1',
      credit: '0.5',
      reason: 'half credit for the method',
    })
    expect(grading.currentResultVersion(attempt.id)?.reason).toBe('teacher_override')
  })
})

describe('attempt log (ARE-058)', () => {
  it('records every step in order and can answer what happened', async () => {
    const { attempt, grading } = await setup()
    grading.appendAttemptEvent(attempt.id, 'saved', '3 answers')
    grading.startGrading(attempt.id)
    grading.finishGrading(attempt.id, { score: score(1), questions })
    const log = grading.listAttemptLog(attempt.id)
    expect(log.map((row) => row.event)).toEqual(['saved', 'grading_started', 'graded'])
    expect(log.every((row) => typeof row.at === 'string' && row.at.length > 0)).toBe(true)
    expect(grading.recentAttemptLog(attempt.id, 1)).toHaveLength(1)
  })
})

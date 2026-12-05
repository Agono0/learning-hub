/**
 * Authored exam corpus (spec 24/09 ARE-128, 24/20 ARE-210 and ARE-211). Runs on
 * a real SQLite file so the schema, the revision history and the published
 * version snapshots are exercised together.
 *
 * The test that matters most is the ARE-210 acceptance case at the end: an
 * attempt sat under version 1 keeps grading against version 1 after the
 * question is edited, which is the whole point of freezing the corpus into the
 * version.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'
import type { ExamQuestionDraft } from '@learning-hub/core/exam-corpus'

const profileDraft = (): ExamProfileDraft => ({
  nameEn: 'Mock paper',
  nameAr: 'ورقة تجريبية',
  regionTag: 'any',
  language: 'ar',
  sourceNote: '',
  config: {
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
        id: 'mcq',
        nameEn: 'Multiple choice',
        nameAr: 'اختيار من متعدد',
        count: 1,
        minutes: null,
        mix: [{ type: 'choice', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
})

const questionDraft = (over: Partial<ExamQuestionDraft> = {}): ExamQuestionDraft => ({
  stableId: 'q-prime',
  type: 'choice',
  level: 'understand',
  prompt: 'أي عدد أولي؟',
  promptDirection: 'auto',
  payload: {
    kind: 'choice',
    options: [
      { id: 'a', text: '٧', correct: true },
      { id: 'b', text: '٨', correct: false },
    ],
  },
  explanation: 'سبعة لا يقبل القسمة إلا على نفسه.',
  ...over,
})

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'examcorpus-')), 'db.sqlite') })
  const profiles = await import('../src/repos/exam-profiles')
  const corpus = await import('../src/repos/exam-corpus')
  const profile = profiles.createExamProfile(profileDraft(), { db, workspaceId: 'local' })
  return { db, profile, corpus, profiles }
}

describe('authored questions', () => {
  it('stores a question with revision 1 and reads it back', async () => {
    const { db, profile, corpus } = await setup()
    const created = corpus.createExamQuestion(profile.id, questionDraft(), { db })
    expect(created.revision).toBe(1)
    expect(created.stableId).toBe('q-prime')
    expect(created.retiredAt).toBeNull()

    const listed = corpus.listExamQuestions(profile.id, { db })
    expect(listed.map((q) => q.stableId)).toEqual(['q-prime'])

    const revisions = corpus.listExamQuestionRevisions(profile.id, 'q-prime', { db })
    expect(revisions).toHaveLength(1)
    expect(revisions[0]?.keyChange).toBe(false)
    expect(revisions[0]?.prompt).toBe('أي عدد أولي؟')
  })

  it('refuses a question that breaks a rule and names the violation', async () => {
    const { db, profile, corpus } = await setup()
    const bad = questionDraft({
      payload: { kind: 'choice', options: [{ id: 'a', text: '٧', correct: false }] },
    })
    expect(() => corpus.createExamQuestion(profile.id, bad, { db })).toThrow(
      /choice_options_too_few|choice_correct_count/,
    )
  })

  it('refuses a second question with the same stable id', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    expect(() => corpus.createExamQuestion(profile.id, questionDraft(), { db })).toThrow()
  })

  it('appends a revision on edit and leaves the older revision untouched', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    const edited = corpus.updateExamQuestion(
      profile.id,
      'q-prime',
      questionDraft({ prompt: 'أي عدد أولي من هذه الأعداد؟' }),
      'clarified the wording',
      { db },
    )
    expect(edited?.revision).toBe(2)

    const first = corpus.getExamQuestionRevision(profile.id, 'q-prime', 1, { db })
    const second = corpus.getExamQuestionRevision(profile.id, 'q-prime', 2, { db })
    expect(first?.prompt).toBe('أي عدد أولي؟')
    expect(second?.prompt).toBe('أي عدد أولي من هذه الأعداد؟')
    expect(second?.changelog).toBe('clarified the wording')
    // Wording only: the key did not change (ARE-211 rule 2).
    expect(second?.keyChange).toBe(false)
    expect(second?.keyHash).toBe(first?.keyHash)
  })

  it('flags a revision that changes the answer key', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    corpus.updateExamQuestion(
      profile.id,
      'q-prime',
      questionDraft({
        payload: {
          kind: 'choice',
          options: [
            { id: 'a', text: '٧', correct: false },
            { id: 'b', text: '٨', correct: true },
          ],
        },
      }),
      'key was wrong',
      { db },
    )
    const second = corpus.getExamQuestionRevision(profile.id, 'q-prime', 2, { db })
    expect(second?.keyChange).toBe(true)
  })

  it('retires a question out of the live list while keeping its history', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    expect(corpus.retireExamQuestion(profile.id, 'q-prime', { db })).toBe(true)
    expect(corpus.listExamQuestions(profile.id, { db })).toEqual([])
    expect(corpus.listExamQuestions(profile.id, { db, includeRetired: true })).toHaveLength(1)
    expect(corpus.listExamQuestionRevisions(profile.id, 'q-prime', { db })).toHaveLength(1)
  })
})

describe('publishing the corpus', () => {
  it('freezes the live questions into the next version with a changelog', async () => {
    const { db, profile, corpus, profiles } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    const published = corpus.publishExamCorpus(profile.id, 'first corpus', { db })
    expect(published?.version).toBe(2)
    expect(published?.questions).toHaveLength(1)
    expect(published?.changelog).toBe('first corpus')

    // The profile moved with its snapshot in the same transaction.
    const after = profiles.getExamProfile(profile.id, { db, workspaceId: 'local' })
    expect(after?.version).toBe(2)
    const stored = corpus.getExamProfileVersionCorpus(profile.id, 2, { db })
    expect(stored?.questions[0]?.stableId).toBe('q-prime')
    expect(stored?.questions[0]?.revision).toBe(1)
  })

  it('leaves retired questions out of a publish but keeps them in older versions', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    corpus.publishExamCorpus(profile.id, 'v1', { db })
    corpus.retireExamQuestion(profile.id, 'q-prime', { db })
    const second = corpus.publishExamCorpus(profile.id, 'v2', { db })
    expect(second?.questions).toEqual([])
    expect(corpus.getExamProfileVersionCorpus(profile.id, 2, { db })?.questions).toHaveLength(1)
  })

  it('ARE-210 acceptance: an attempt under version 1 still grades against version 1 after an edit', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    const v1 = corpus.publishExamCorpus(profile.id, 'sat under this', { db })
    expect(v1?.version).toBe(2)

    // The learner answered option 'a', the key as published in version 2.
    const satUnder = v1!.questions[0]!
    const answeredCorrectly =
      satUnder.payload.kind === 'choice' &&
      satUnder.payload.options.find((o) => o.id === 'a')?.correct
    expect(answeredCorrectly).toBe(true)

    // The author then moves the key to option 'b'.
    corpus.updateExamQuestion(
      profile.id,
      'q-prime',
      questionDraft({
        payload: {
          kind: 'choice',
          options: [
            { id: 'a', text: '٧', correct: false },
            { id: 'b', text: '٨', correct: true },
          ],
        },
      }),
      'key moved',
      { db },
    )

    // Version 2 still holds the revision and the key the attempt was sat under.
    const frozen = corpus.getExamProfileVersionCorpus(profile.id, 2, { db })
    const frozenQuestion = frozen!.questions[0]!
    expect(frozenQuestion.revision).toBe(1)
    expect(frozenQuestion.payload.kind).toBe('choice')
    const keyAtSitting =
      frozenQuestion.payload.kind === 'choice'
        ? frozenQuestion.payload.options.find((o) => o.correct)?.id
        : null
    expect(keyAtSitting).toBe('a')

    // The live question has moved on, which is exactly why the version is frozen.
    const live = corpus.getExamQuestion(profile.id, 'q-prime', { db })
    expect(live?.revision).toBe(2)
  })
})

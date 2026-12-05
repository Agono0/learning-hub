/**
 * Authored exam passages (spec 24/09 ARE-129). Runs on a real SQLite file so the
 * passage table, the question link and the version snapshot are exercised
 * together.
 *
 * The two cases that matter: a published version keeps the passage text it froze
 * after the passage is edited (rule 4 / ARE-006), and a passage a running
 * attempt reads from refuses edits with the reason until that attempt closes.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamPassageDraft } from '@learning-hub/core/exam-corpus'
import { eq } from 'drizzle-orm'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'
import { examAttempts } from '../src/schema'

const profileDraft = (): ExamProfileDraft => ({
  nameEn: 'Reading paper',
  nameAr: 'ورقة قراءة',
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
        id: 'reading',
        nameEn: 'Reading',
        nameAr: 'قراءة',
        count: 1,
        minutes: null,
        mix: [{ type: 'choice', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
})

const passageDraft = (over: Partial<ExamPassageDraft> = {}): ExamPassageDraft => ({
  stableId: 'p-reading',
  title: 'نص القراءة',
  body: 'قرأ الطالب النص ثم أجاب عن الأسئلة.',
  language: 'ar',
  direction: 'rtl',
  footnotes: [{ id: 'f1', anchor: 'النص', text: 'ما يُقرأ.' }],
  wordsPerMinute: 60,
  ...over,
})

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'exampassages-')), 'db.sqlite') })
  const profiles = await import('../src/repos/exam-profiles')
  const passages = await import('../src/repos/exam-passages')
  const corpus = await import('../src/repos/exam-corpus')
  const profile = profiles.createExamProfile(profileDraft(), { db, workspaceId: 'local' })
  return { db, profile, passages, corpus, profiles }
}

/** Store a running attempt against one profile version, as the sim would. */
function startRunningAttempt(
  db: Awaited<ReturnType<typeof setup>>['db'],
  profileId: number,
  profileVersion: number,
) {
  const at = new Date().toISOString()
  return db
    .insert(examAttempts)
    .values({
      profileId,
      profileVersion,
      configSnapshot: profileDraft().config,
      paper: { sections: [] } as never,
      answers: [],
      status: 'running',
      startedAt: at,
      endsAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      createdAt: at,
      updatedAt: at,
    })
    .returning()
    .get()
}

describe('authored passages', () => {
  it('stores a passage with its word count and reading estimate', async () => {
    const { db, profile, passages } = await setup()
    const created = passages.createExamPassage(profile.id, passageDraft(), { db })
    expect(created.stableId).toBe('p-reading')
    expect(created.wordCount).toBe(7)
    expect(created.readingMinutes).toBe(1)
    expect(created.footnotes).toHaveLength(1)

    const listed = passages.listExamPassages(profile.id, { db })
    expect(listed.map((p) => p.stableId)).toEqual(['p-reading'])
  })

  it('refuses a footnote whose anchor is not a span of the body', async () => {
    const { db, profile, passages } = await setup()
    const bad = passageDraft({ footnotes: [{ id: 'f1', anchor: 'غير موجود', text: 'شرح' }] })
    expect(() => passages.createExamPassage(profile.id, bad, { db })).toThrow(
      /passage_footnote_anchor_not_found/,
    )
  })

  it('recomputes the counts on edit and keeps retired passages out of the live list', async () => {
    const { db, profile, passages } = await setup()
    passages.createExamPassage(profile.id, passageDraft(), { db })
    const edited = passages.updateExamPassage(
      profile.id,
      'p-reading',
      passageDraft({ body: 'نص أقصر.', wordsPerMinute: null, footnotes: [] }),
      { db },
    )
    expect(edited?.wordCount).toBe(2)
    expect(edited?.readingMinutes).toBeNull()

    expect(passages.retireExamPassage(profile.id, 'p-reading', { db })).toBe(true)
    expect(passages.listExamPassages(profile.id, { db })).toEqual([])
    expect(passages.listExamPassages(profile.id, { db, includeRetired: true })).toHaveLength(1)
  })

  it('publishing freezes the passages beside the questions', async () => {
    const { db, profile, passages, corpus } = await setup()
    passages.createExamPassage(profile.id, passageDraft(), { db })
    corpus.createExamQuestion(
      profile.id,
      {
        stableId: 'q-1',
        type: 'choice',
        level: 'understand',
        prompt: 'ماذا فعل الطالب؟',
        promptDirection: 'auto',
        payload: {
          kind: 'choice',
          options: [
            { id: 'a', text: 'قرأ', correct: true },
            { id: 'b', text: 'كتب', correct: false },
          ],
        },
        explanation: '',
        passageStableId: 'p-reading',
      },
      { db },
    )
    const published = corpus.publishExamCorpus(profile.id, 'أول نشر', { db })
    expect(published?.passages.map((p) => p.stableId)).toEqual(['p-reading'])
    expect(published?.passages[0]?.wordCount).toBe(7)
    expect(published?.questions[0]?.passageStableId).toBe('p-reading')

    const read = corpus.getExamProfileVersionCorpus(profile.id, published!.version, { db })
    expect(read?.passages[0]?.body).toBe('قرأ الطالب النص ثم أجاب عن الأسئلة.')
  })

  it('ARE-129 acceptance: a locked passage refuses edits with the reason until the attempt closes', async () => {
    const { db, profile, passages, corpus } = await setup()
    passages.createExamPassage(profile.id, passageDraft(), { db })
    const published = corpus.publishExamCorpus(profile.id, '', { db })
    const attempt = startRunningAttempt(db, profile.id, published!.version)

    expect(passages.isExamPassageLocked(profile.id, 'p-reading', { db })).toBe(true)
    expect(() =>
      passages.updateExamPassage(
        profile.id,
        'p-reading',
        passageDraft({ body: 'نص آخر.', footnotes: [] }),
        { db },
      ),
    ).toThrow(/passage_locked/)

    // A published version keeps the text it froze, whatever happens next.
    const frozen = corpus.getExamProfileVersionCorpus(profile.id, published!.version, { db })
    expect(frozen?.passages[0]?.body).toBe('قرأ الطالب النص ثم أجاب عن الأسئلة.')

    db.update(examAttempts)
      .set({ status: 'submitted' })
      .where(eq(examAttempts.id, attempt.id))
      .run()

    expect(passages.isExamPassageLocked(profile.id, 'p-reading', { db })).toBe(false)
    const edited = passages.updateExamPassage(
      profile.id,
      'p-reading',
      passageDraft({ body: 'نص جديد بعد الإغلاق.', footnotes: [] }),
      { db },
    )
    expect(edited?.body).toBe('نص جديد بعد الإغلاق.')
  })

  it('refuses a question that points at an unknown or retired passage', async () => {
    const { db, profile, passages, corpus } = await setup()
    const question = (passageStableId: string) => ({
      stableId: `q-${passageStableId}`,
      type: 'choice' as const,
      level: 'understand' as const,
      prompt: 'سؤال',
      promptDirection: 'auto' as const,
      payload: {
        kind: 'choice' as const,
        options: [
          { id: 'a', text: '١', correct: true },
          { id: 'b', text: '٢', correct: false },
        ],
      },
      explanation: '',
      passageStableId,
    })
    expect(() => corpus.createExamQuestion(profile.id, question('p-missing'), { db })).toThrow(
      /passage_reference_unknown/,
    )

    passages.createExamPassage(profile.id, passageDraft(), { db })
    passages.retireExamPassage(profile.id, 'p-reading', { db })
    expect(() => corpus.createExamQuestion(profile.id, question('p-reading'), { db })).toThrow(
      /passage_reference_retired/,
    )
  })
})

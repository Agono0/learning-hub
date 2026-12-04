/**
 * Question provenance in the corpus (spec 24/16 ARE-186). Runs on a real SQLite
 * file so the stored columns, the default for rows written without provenance,
 * and the frozen copy in a published version are exercised together.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { exportProvenanceBlock } from '@learning-hub/core/exam-attribution'
import type { ExamQuestionDraft } from '@learning-hub/core/exam-corpus'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'

const profileDraft = (): ExamProfileDraft => ({
  nameEn: 'Provenance paper',
  nameAr: 'ورقة المصادر',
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
        minutes: 30,
        mix: [{ type: 'choice', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
})

const questionDraft = (over: Partial<ExamQuestionDraft> = {}): ExamQuestionDraft => ({
  stableId: 'q-1',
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
  explanation: '',
  ...over,
})

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'examattrib-')), 'db.sqlite') })
  const profiles = await import('../src/repos/exam-profiles')
  const corpus = await import('../src/repos/exam-corpus')
  const profile = profiles.createExamProfile(profileDraft(), { db, workspaceId: 'local' })
  return { db, profile, corpus }
}

describe('question provenance', () => {
  it('stores the source, reference and license note', async () => {
    const { db, profile, corpus } = await setup()
    const created = corpus.createExamQuestion(
      profile.id,
      questionDraft({
        provenance: {
          source: 'file_import',
          ref: 'past-paper-2019.pdf',
          licenseNote: 'راجع شروط الاستخدام',
        },
      }),
      { db },
    )
    expect(created.provenance).toEqual({
      source: 'file_import',
      ref: 'past-paper-2019.pdf',
      licenseNote: 'راجع شروط الاستخدام',
    })
    const reread = corpus.getExamQuestion(profile.id, 'q-1', { db })
    expect(reread?.provenance.source).toBe('file_import')
  })

  it('ARE-186 rule 4: a question saved without provenance reads back as unknown', async () => {
    const { db, profile, corpus } = await setup()
    const created = corpus.createExamQuestion(profile.id, questionDraft(), { db })
    expect(created.provenance).toEqual({ source: 'unknown', ref: null, licenseNote: '' })
  })

  it('keeps provenance current on edit', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(profile.id, questionDraft(), { db })
    const edited = corpus.updateExamQuestion(
      profile.id,
      'q-1',
      questionDraft({ provenance: { source: 'pasted', licenseNote: '' } }),
      'مصدر',
      { db },
    )
    expect(edited?.provenance.source).toBe('pasted')
  })

  it('ARE-186 acceptance: a published version carries the provenance into exports', async () => {
    const { db, profile, corpus } = await setup()
    corpus.createExamQuestion(
      profile.id,
      questionDraft({
        provenance: {
          source: 'file_import',
          ref: 'past-paper-2019.pdf',
          licenseNote: 'past papers may have usage terms',
        },
      }),
      { db },
    )
    const published = corpus.publishExamCorpus(profile.id, '', { db })
    const frozen = corpus.getExamProfileVersionCorpus(profile.id, published!.version, { db })
    const block = exportProvenanceBlock(
      (frozen?.questions ?? []).map((q) => ({ stableId: q.stableId, provenance: q.provenance })),
    )
    expect(block).toEqual([
      'q-1: file_import (past-paper-2019.pdf) - past papers may have usage terms',
    ])
  })
})

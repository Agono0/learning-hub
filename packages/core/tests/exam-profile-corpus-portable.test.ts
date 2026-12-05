import { describe, expect, it } from 'vitest'
import { exportDeckToJSON } from '../src/anki-export'
import {
  EXAM_PROFILE_PRESETS,
  examCorpusHash,
  importExamProfileDocument,
  previewExamQuestionImport,
  previewNewDrafts,
  serializeExamProfileDocument,
  toExamProfileDocument,
} from '../src/exam-profiles'
import type { ExamQuestionDraft } from '../src/exam-corpus/types'
import { configHash } from '../src/exam-profiles/versions'

const preset = EXAM_PROFILE_PRESETS[0]!
const draft = (id: string, prompt: string): ExamQuestionDraft => ({
  stableId: id,
  type: 'choice',
  level: 'understand',
  prompt,
  promptDirection: 'auto',
  payload: {
    kind: 'choice',
    options: [
      { id: 'a', text: 'one', correct: true },
      { id: 'b', text: 'two', correct: false },
    ],
  },
  explanation: 'because',
  passageStableId: null,
})
const profile = { ...preset }

describe('portable corpus', () => {
  it('round-trips questions and config: same config hash, same corpus hash', () => {
    const qs = [draft('q1', 'First?'), draft('q2', 'ما هو؟')]
    const doc = toExamProfileDocument(profile, { questions: qs, passages: [] })
    const text = serializeExamProfileDocument(doc)
    const back = importExamProfileDocument(JSON.parse(text))
    expect(back.ok).toBe(true)
    if (!back.ok) return
    expect(configHash(back.draft.config)).toBe(configHash(profile.config))
    expect(examCorpusHash(back.questions, back.passages)).toBe(
      examCorpusHash(doc.questions!, doc.passages!),
    )
    expect(back.questions).toHaveLength(2)
  })

  it('reads a version 1 file as a profile with no questions', () => {
    const doc = { ...toExamProfileDocument(profile), formatVersion: 1 }
    const back = importExamProfileDocument(doc)
    expect(back.ok && back.questions.length).toBe(0)
  })

  it('refuses a document whose question breaks the corpus rules, with its path', () => {
    const bad = draft('q1', '')
    const doc = toExamProfileDocument(profile, { questions: [bad] })
    const r = importExamProfileDocument(doc)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.violations.some((v) => v.path === 'questions[0].prompt')).toBe(true)
  })

  it('refuses a question that names an unknown passage', () => {
    const q = { ...draft('q1', 'x?'), passageStableId: 'nope' }
    const r = importExamProfileDocument(
      toExamProfileDocument(profile, { questions: [q], passages: [] }),
    )
    expect(r.ok).toBe(false)
  })
})

describe('text import preview', () => {
  const deck = exportDeckToJSON({
    name: 'Bio',
    cards: [
      {
        type: 'basic',
        content: { basic: { front: 'Powerhouse?', back: 'Mitochondria' } },
        tags: [],
      },
      {
        type: 'basic',
        content: { basic: { front: 'Powerhouse?', back: 'Mitochondria' } },
        tags: [],
      },
      {
        type: 'mcq',
        content: { mcq: { question: 'Pick', options: ['a', 'b'], correctIndex: 1 } },
        tags: [],
      },
      { type: 'sketch', content: { sketch: { prompt: 'Draw', reference: '' } } as never, tags: [] },
    ],
  })

  it('classifies rows and writes nothing (pure data)', () => {
    const p = previewExamQuestionImport('hub-deck', JSON.stringify(deck))
    expect(p.counts.new).toBe(2)
    expect(p.counts.duplicate).toBe(1)
    expect(p.counts.total).toBe(p.rows.length)
    expect(previewNewDrafts(p)).toHaveLength(2)
    expect(
      p.rows.every((r) => r.status !== 'new' || r.draft?.provenance?.source === 'deck_import'),
    ).toBe(true)
  })

  it('skips ids already in the profile and changes the fingerprint with the input', () => {
    const text = JSON.stringify(deck)
    const first = previewExamQuestionImport('hub-deck', text)
    const ids = previewNewDrafts(first).map((d) => d.stableId)
    const again = previewExamQuestionImport('hub-deck', text, { existingStableIds: ids })
    expect(again.counts.new).toBe(0)
    expect(again.fingerprint).not.toBe(first.fingerprint)
    expect(previewExamQuestionImport('hub-deck', text + ' ').fingerprint).not.toBe(
      first.fingerprint,
    )
  })

  it('reads Anki text, with a blank answer reported as invalid', () => {
    const p = previewExamQuestionImport('anki-txt', 'Capital of Egypt?\tCairo\nNo answer\n')
    expect(p.counts.new).toBe(1)
    expect(p.counts.invalid).toBe(1)
  })

  it('throws for input that is not the format', () => {
    expect(() => previewExamQuestionImport('hub-deck', 'not json')).toThrow()
  })
})

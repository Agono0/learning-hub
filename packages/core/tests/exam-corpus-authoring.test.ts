/**
 * Passage, media and feedback authoring (spec 24/09 ARE-129, ARE-131, ARE-132).
 *
 * These are the rules the editor leans on: a passage counts Arabic words the
 * same whether or not it is vowelled, a footnote marker must have a span to sit
 * on, and the health check separates "this would ship inaccessible" (an image
 * with no alt) from "this would ship thin" (no explanation, no option feedback).
 */
import { describe, expect, it } from 'vitest'
import {
  auditExamCorpus,
  countPassageWords,
  passageReadingMinutes,
  passesExamCorpusHealthCheck,
  stripArabicMarks,
  toPassageAtVersion,
  validateExamPassage,
  validateExamQuestion,
  type ExamPassageDraft,
  type ExamQuestionDraft,
} from '../src/exam-corpus'

const passage = (over: Partial<ExamPassageDraft> = {}): ExamPassageDraft => ({
  stableId: 'p-1',
  title: 'نص قصير',
  body: 'قرأ الطالب النص ثم أجاب عن الأسئلة.',
  language: 'ar',
  direction: 'rtl',
  footnotes: [],
  wordsPerMinute: null,
  ...over,
})

const question = (over: Partial<ExamQuestionDraft> = {}): ExamQuestionDraft => ({
  stableId: 'q-1',
  type: 'choice',
  level: 'understand',
  prompt: 'ماذا فعل الطالب؟',
  promptDirection: 'auto',
  payload: {
    kind: 'choice',
    options: [
      { id: 'a', text: 'قرأ النص', correct: true, feedback: 'صحيح، القراءة أولًا.' },
      { id: 'b', text: 'كتب النص', correct: false, feedback: 'النص كان مقروءًا لا مكتوبًا.' },
    ],
  },
  explanation: 'بدأ الطالب بالقراءة.',
  ...over,
})

describe('passages', () => {
  it('counts Arabic words the same vowelled and unvowelled (ARE-129)', () => {
    const plain = 'قرأ الطالب النص ثم أجاب عن الأسئلة'
    const vowelled = 'قَرَأَ الطَّالِبُ النَّصَّ ثُمَّ أَجَابَ عَنِ الأَسْئِلَة'
    expect(countPassageWords(plain)).toBe(7)
    expect(countPassageWords(vowelled)).toBe(countPassageWords(plain))
    expect(stripArabicMarks(vowelled)).toBe(vowelled.replace(/[\u064B-\u0652]/g, ''))
  })

  it('does not count bare punctuation as a word', () => {
    expect(countPassageWords('نص — نص.  !  ')).toBe(2)
  })

  it('estimates reading time from the declared speed and floors at one minute', () => {
    expect(passageReadingMinutes(0, 100)).toBe(0)
    expect(passageReadingMinutes(1, 100)).toBe(1)
    expect(passageReadingMinutes(250, 100)).toBe(3)
    expect(passageReadingMinutes(250, null)).toBeNull()
  })

  it('accepts a well-formed passage with a footnote on a real span', () => {
    expect(
      validateExamPassage(passage({ footnotes: [{ id: 'f1', anchor: 'النص', text: 'ما يُقرأ.' }] })),
    ).toEqual([])
  })

  it('refuses a footnote whose anchor is not in the body (ARE-129 rule 2)', () => {
    const codes = validateExamPassage(
      passage({ footnotes: [{ id: 'f1', anchor: 'غير موجود', text: 'شرح' }] }),
    ).map((v) => v.code)
    expect(codes).toContain('passage_footnote_anchor_not_found')
  })

  it('refuses an empty body, an unknown language and a non-positive speed', () => {
    const codes = validateExamPassage(
      passage({ body: '   ', language: 'fr' as never, wordsPerMinute: 0 }),
    ).map((v) => v.code)
    expect(codes).toEqual(
      expect.arrayContaining([
        'passage_body_missing',
        'passage_language_invalid',
        'passage_words_per_minute_invalid',
      ]),
    )
  })

  it('freezes a passage with its word count for a published version', () => {
    const frozen = toPassageAtVersion(passage())
    expect(frozen.stableId).toBe('p-1')
    expect(frozen.wordCount).toBe(7)
    expect(frozen.direction).toBe('rtl')
  })
})

describe('media in questions (ARE-131)', () => {
  it('accepts a question with an image that carries alt text', () => {
    const draft = question({
      payload: {
        kind: 'choice',
        options: [
          { id: 'a', text: '١', correct: true },
          { id: 'b', text: '٢', correct: false },
        ],
        media: [{ id: 'm1', kind: 'image', source: 'att-1', alt: 'رسم بياني', language: 'ar' }],
      },
    })
    expect(validateExamQuestion(draft)).toEqual([])
  })

  it('refuses media with no source and a duplicated media id', () => {
    const codes = validateExamQuestion(
      question({
        payload: {
          kind: 'choice',
          options: [
            { id: 'a', text: '١', correct: true },
            { id: 'b', text: '٢', correct: false },
          ],
          media: [
            { id: 'm1', kind: 'image', source: '  ', alt: '', language: 'ar' },
            { id: 'm1', kind: 'audio', source: 'att-2', alt: '', language: 'ar' },
          ],
        },
      }),
    ).map((v) => v.code)
    expect(codes).toContain('media_source_missing')
    expect(codes).toContain('media_id_duplicate')
  })

  it('ARE-131 acceptance: a missing image alt fails the health check', () => {
    const issues = auditExamCorpus({
      questions: [
        question({
          payload: {
            kind: 'choice',
            options: [
              { id: 'a', text: '١', correct: true },
              { id: 'b', text: '٢', correct: false },
            ],
            media: [{ id: 'm1', kind: 'image', source: 'att-1', alt: '', language: 'ar' }],
          },
        }),
      ],
    })
    const alt = issues.find((i) => i.code === 'media_alt_missing')
    expect(alt?.severity).toBe('error')
    expect(alt?.path).toBe('questions.q-1.payload.media.0.alt')
    expect(passesExamCorpusHealthCheck(issues)).toBe(false)
  })

  it('does not ask audio for alt text (ARE-125 rule 3 carries a transcript)', () => {
    const issues = auditExamCorpus({
      questions: [
        question({
          payload: {
            kind: 'choice',
            options: [
              { id: 'a', text: '١', correct: true },
              { id: 'b', text: '٢', correct: false },
            ],
            media: [{ id: 'm1', kind: 'audio', source: 'att-1', alt: '', language: 'ar' }],
          },
        }),
      ],
    })
    expect(issues.some((i) => i.code === 'media_alt_missing')).toBe(false)
  })
})

describe('health check (ARE-132)', () => {
  it('ARE-132 rule 4: a missing explanation is a hint, never an error', () => {
    const issues = auditExamCorpus({ questions: [question({ explanation: '' })] })
    const missing = issues.find((i) => i.code === 'explanation_missing')
    expect(missing?.severity).toBe('hint')
    expect(passesExamCorpusHealthCheck(issues)).toBe(true)
  })

  it('ARE-132 rule 2: a choice option without feedback is a hint', () => {
    const issues = auditExamCorpus({
      questions: [
        question({
          payload: {
            kind: 'choice',
            options: [
              { id: 'a', text: '١', correct: true },
              { id: 'b', text: '٢', correct: false, feedback: 'ليست أولية.' },
            ],
          },
        }),
      ],
    })
    const hints = issues.filter((i) => i.code === 'option_feedback_missing')
    expect(hints).toHaveLength(1)
    expect(hints[0]?.severity).toBe('hint')
  })

  it('refuses to store blank feedback but allows it to be absent', () => {
    const withBlank = question({
      payload: {
        kind: 'choice',
        options: [
          { id: 'a', text: '١', correct: true, feedback: '   ' },
          { id: 'b', text: '٢', correct: false },
        ],
      },
    })
    expect(validateExamQuestion(withBlank).map((v) => v.code)).toContain('option_feedback_blank')
    expect(validateExamQuestion(question())).toEqual([])
  })

  it('flags a question pointing at a passage that is not in the corpus', () => {
    const issues = auditExamCorpus({
      questions: [question({ passageStableId: 'p-missing' })],
      passages: [passage()],
    })
    const unknown = issues.find((i) => i.code === 'passage_reference_unknown')
    expect(unknown?.severity).toBe('error')
    expect(passesExamCorpusHealthCheck(issues)).toBe(false)
  })

  it('a question pointing at a known passage is clean', () => {
    const issues = auditExamCorpus({
      questions: [question({ passageStableId: 'p-1' })],
      passages: [passage()],
    })
    expect(passesExamCorpusHealthCheck(issues)).toBe(true)
  })

  it('puts errors before hints', () => {
    const issues = auditExamCorpus({
      questions: [question({ explanation: '', passageStableId: 'p-missing' })],
      passages: [],
    })
    expect(issues[0]?.severity).toBe('error')
    expect(issues.at(-1)?.severity).toBe('hint')
  })
})

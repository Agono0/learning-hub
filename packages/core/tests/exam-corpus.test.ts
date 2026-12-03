import { describe, expect, it } from 'vitest'
import {
  isKeyChange,
  questionKeyHash,
  validateExamQuestion,
  type ExamQuestionDraft,
} from '../src/exam-corpus'

const choice = (over: Partial<ExamQuestionDraft> = {}): ExamQuestionDraft => ({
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
      { id: 'c', text: '٩', correct: false },
    ],
  },
  explanation: 'سبعة لا يقبل القسمة إلا على نفسه.',
  ...over,
})

const typed = (over: Partial<ExamQuestionDraft> = {}): ExamQuestionDraft => ({
  stableId: 'q-2',
  type: 'typed',
  level: 'remember',
  prompt: 'اكتب اسم العاصمة',
  promptDirection: 'rtl',
  payload: { kind: 'typed', accepted: ['القاهرة', 'Cairo'], caseSensitive: false },
  explanation: '',
  ...over,
})

const codes = (draft: ExamQuestionDraft) => validateExamQuestion(draft).map((v) => v.code)

describe('validateExamQuestion', () => {
  it('accepts a choice question with two or more options and one correct', () => {
    expect(validateExamQuestion(choice())).toEqual([])
  })

  it('accepts a typed question with at least one accepted answer', () => {
    expect(validateExamQuestion(typed())).toEqual([])
  })

  it('rejects a choice question with fewer than two options', () => {
    const draft = choice({
      payload: { kind: 'choice', options: [{ id: 'a', text: '٧', correct: true }] },
    })
    expect(codes(draft)).toContain('choice_options_too_few')
  })

  it('rejects a choice question with no correct option and with two correct ones', () => {
    const none = choice({
      payload: {
        kind: 'choice',
        options: [
          { id: 'a', text: '٧', correct: false },
          { id: 'b', text: '٨', correct: false },
        ],
      },
    })
    const two = choice({
      payload: {
        kind: 'choice',
        options: [
          { id: 'a', text: '٧', correct: true },
          { id: 'b', text: '٨', correct: true },
        ],
      },
    })
    expect(codes(none)).toContain('choice_correct_count')
    expect(codes(two)).toContain('choice_correct_count')
    expect(validateExamQuestion(none)[0]?.params).toEqual({ correct: 0 })
  })

  it('rejects a typed question with no accepted answer or a blank one', () => {
    expect(
      codes(typed({ payload: { kind: 'typed', accepted: [], caseSensitive: false } })),
    ).toContain('typed_answers_empty')
    expect(
      codes(typed({ payload: { kind: 'typed', accepted: ['   '], caseSensitive: false } })),
    ).toContain('typed_answer_blank')
  })

  it('rejects a payload whose kind does not match the question type', () => {
    expect(codes(choice({ type: 'typed' }))).toContain('payload_kind_mismatch')
  })

  it('rejects a missing stable id, prompt, type and level, and names each one', () => {
    const draft = choice({
      stableId: '  ',
      prompt: '',
      type: 'essay' as never,
      level: 'analyse' as never,
    })
    const found = codes(draft)
    expect(found).toEqual(
      expect.arrayContaining([
        'stable_id_missing',
        'question_type_invalid',
        'question_level_invalid',
        'question_prompt_missing',
      ]),
    )
  })

  it('rejects a duplicate option id and a blank option text', () => {
    const draft = choice({
      payload: {
        kind: 'choice',
        options: [
          { id: 'a', text: '٧', correct: true },
          { id: 'a', text: '  ', correct: false },
        ],
      },
    })
    expect(codes(draft)).toEqual(
      expect.arrayContaining(['choice_option_id_duplicate', 'choice_option_text_missing']),
    )
  })

  it('carries a message key and a path on every violation', () => {
    const [first] = validateExamQuestion(choice({ prompt: '' }))
    expect(first?.messageKey).toBe('exam.corpus.error.question_prompt_missing')
    expect(first?.path).toBe('prompt')
  })
})

describe('questionKeyHash', () => {
  it('ignores the wording and the explanation, so a rewrite is not a key change', () => {
    const before = questionKeyHash(choice().payload)
    const after = questionKeyHash(
      choice({
        prompt: 'أي عدد أولي من هذه الأعداد؟',
        explanation: 'شرح مختلف تماما.',
      }).payload,
    )
    expect(after).toBe(before)
  })

  it('changes when the correct option changes', () => {
    const before = questionKeyHash(choice().payload)
    const after = questionKeyHash({
      kind: 'choice',
      options: [
        { id: 'a', text: '٧', correct: false },
        { id: 'b', text: '٨', correct: true },
        { id: 'c', text: '٩', correct: false },
      ],
    })
    expect(after).not.toBe(before)
  })

  it('ignores the order of accepted answers and their case when matching is case-insensitive', () => {
    const first = questionKeyHash({
      kind: 'typed',
      accepted: ['Cairo', 'القاهرة'],
      caseSensitive: false,
    })
    const second = questionKeyHash({
      kind: 'typed',
      accepted: ['القاهرة', ' cairo '],
      caseSensitive: false,
    })
    expect(second).toBe(first)
  })

  it('separates answers that only differ in case when matching is case-sensitive', () => {
    const lower = questionKeyHash({ kind: 'typed', accepted: ['cairo'], caseSensitive: true })
    const upper = questionKeyHash({ kind: 'typed', accepted: ['Cairo'], caseSensitive: true })
    expect(upper).not.toBe(lower)
  })

  it('is stable for the same key across calls', () => {
    expect(questionKeyHash(typed().payload)).toBe(questionKeyHash(typed().payload))
  })
})

describe('isKeyChange', () => {
  it('never flags the first revision', () => {
    expect(isKeyChange(null, 'deadbeef')).toBe(false)
  })

  it('flags a different key and clears an unchanged one', () => {
    expect(isKeyChange('deadbeef', 'deadbeef')).toBe(false)
    expect(isKeyChange('deadbeef', 'cafebabe')).toBe(true)
  })
})

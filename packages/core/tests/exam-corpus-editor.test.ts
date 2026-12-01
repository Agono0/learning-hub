/**
 * Editor helpers for authored questions and passages (ARE-128 to ARE-132).
 *
 * These are the button behaviours: marking one option correct clears the rest,
 * the last option cannot be removed, clearing feedback removes the field rather
 * than storing an empty string, and the passage counts follow the body.
 */
import { describe, expect, it } from 'vitest'
import {
  addChoiceOption,
  addFootnote,
  addMediaRef,
  blankPassageDraft,
  blankQuestionDraft,
  passageStats,
  removeChoiceOption,
  removeFootnote,
  removeMediaRef,
  setOptionCorrect,
  setOptionFeedback,
  setOptionText,
  updateMediaRef,
} from '../src/exam-corpus'

describe('question editor helpers', () => {
  it('starts from one empty option with nothing marked correct', () => {
    const draft = blankQuestionDraft('q-1')
    expect(draft.payload.kind).toBe('choice')
    if (draft.payload.kind !== 'choice') throw new Error('unreachable')
    expect(draft.payload.options).toHaveLength(1)
    expect(draft.payload.options[0]?.correct).toBe(false)
    expect(draft.provenance?.source).toBe('authored')
  })

  it('marks exactly one option correct', () => {
    let draft = addChoiceOption(blankQuestionDraft('q-1'), 'b')
    draft = setOptionCorrect(draft, 'a')
    draft = setOptionCorrect(draft, 'b')
    if (draft.payload.kind !== 'choice') throw new Error('unreachable')
    expect(draft.payload.options.map((o) => o.correct)).toEqual([false, true])
  })

  it('keeps the last option and removes the others', () => {
    const two = addChoiceOption(blankQuestionDraft('q-1'), 'b')
    const one = removeChoiceOption(two, 'b')
    if (one.payload.kind !== 'choice') throw new Error('unreachable')
    expect(one.payload.options.map((o) => o.id)).toEqual(['a'])
    expect(removeChoiceOption(one, 'a')).toBe(one)
  })

  it('clears feedback when it is emptied rather than storing a blank', () => {
    let draft = setOptionFeedback(blankQuestionDraft('q-1'), 'a', 'صحيح')
    if (draft.payload.kind !== 'choice') throw new Error('unreachable')
    expect(draft.payload.options[0]?.feedback).toBe('صحيح')
    draft = setOptionFeedback(draft, 'a', '')
    if (draft.payload.kind !== 'choice') throw new Error('unreachable')
    expect(draft.payload.options[0]?.feedback).toBeUndefined()
  })

  it('never mutates the draft it is given', () => {
    const draft = blankQuestionDraft('q-1')
    const next = setOptionText(draft, 'a', 'نص')
    expect(draft.payload.kind === 'choice' && draft.payload.options[0]?.text).toBe('')
    expect(next.payload.kind === 'choice' && next.payload.options[0]?.text).toBe('نص')
  })

  it('adds, edits and removes media references', () => {
    let draft = addMediaRef(blankQuestionDraft('q-1'), {
      id: 'm1',
      kind: 'image',
      source: 'att-1',
      alt: '',
      language: 'ar',
    })
    draft = updateMediaRef(draft, 'm1', { alt: 'رسم بياني' })
    expect(draft.payload.media?.[0]?.alt).toBe('رسم بياني')
    draft = removeMediaRef(draft, 'm1')
    expect(draft.payload.media).toEqual([])
  })
})

describe('passage editor helpers', () => {
  it('starts in the profile language with the matching direction', () => {
    expect(blankPassageDraft('p-1', 'ar').direction).toBe('rtl')
    expect(blankPassageDraft('p-1', 'en').direction).toBe('ltr')
  })

  it('counts words live and estimates reading time from the declared speed', () => {
    const draft = { ...blankPassageDraft('p-1'), body: 'قرأ الطالب النص.', wordsPerMinute: 60 }
    expect(passageStats(draft)).toEqual({ words: 3, readingMinutes: 1 })
    expect(passageStats({ ...draft, wordsPerMinute: null }).readingMinutes).toBeNull()
  })

  it('adds and removes footnotes without touching the others', () => {
    let draft = addFootnote(blankPassageDraft('p-1'), { id: 'f1', anchor: 'النص', text: 'شرح' })
    draft = addFootnote(draft, { id: 'f2', anchor: 'الطالب', text: 'شرح آخر' })
    expect(draft.footnotes).toHaveLength(2)
    draft = removeFootnote(draft, 'f1')
    expect(draft.footnotes.map((f) => f.id)).toEqual(['f2'])
  })
})

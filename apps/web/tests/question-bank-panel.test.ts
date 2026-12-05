/** Server render and helpers for the question bank panels (LMS-210). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  QuestionBankEditor,
  itemForm,
  mergeItemForm,
  reachLineText,
} from '../src/components/QuestionBankEditor'
import { QuestionBankListPanel } from '../src/components/QuestionBankListPanel'
import { CourseBankPinPanel, bankErrorKey } from '../src/components/CourseBankPinPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('bankErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(bankErrorKey('marks_awarded')).toBe('l9.bank.err.marks_awarded')
    expect(bankErrorKey('referenced')).toBe('l9.bank.err.referenced')
    expect(bankErrorKey('staff_only')).toBe('l9.bank.err.staff')
    expect(bankErrorKey(undefined)).toBe('l9.bank.err.generic')
  })
})

describe('the item form', () => {
  const exercise = {
    type: 'mcq',
    prompt: 'Which one?',
    options: ['a', 'b'],
    answer: 1,
    explanation: 'because',
  }

  it('splits the wording from what decides the mark, and merges it back unchanged', () => {
    const form = itemForm(exercise)
    expect(form.prompt).toBe('Which one?')
    expect(JSON.parse(form.rest)).toEqual({ type: 'mcq', options: ['a', 'b'], answer: 1 })
    const merged = mergeItemForm(form)
    expect(merged.ok).toBe(true)
    expect(merged.ok && merged.exercise).toEqual(exercise)
  })

  it('refuses an empty question and answer fields that are not an object', () => {
    expect(mergeItemForm({ prompt: '', explanation: '', hint: '', rest: '{}' })).toEqual({
      ok: false,
      error: 'prompt',
    })
    expect(mergeItemForm({ prompt: 'Q', explanation: '', hint: '', rest: '[]' })).toEqual({
      ok: false,
      error: 'json',
    })
    expect(mergeItemForm({ prompt: 'Q', explanation: '', hint: '', rest: '{oops' })).toEqual({
      ok: false,
      error: 'json',
    })
  })
})

describe('reachLineText', () => {
  it('names the course, the version it pinned and its graded attempts', () => {
    const line = reachLineText(
      { courseId: '1', courseTitle: 'Algebra', pinnedVersion: 3, state: 'behind', attempts: 4 },
      t,
    )
    expect(line).toContain('Algebra')
    expect(line).toContain('3')
    expect(line).toContain('4')
  })
})

describe('QuestionBankEditor', () => {
  it('renders nothing without a bank, and mirrors in Arabic', () => {
    expect(html(React.createElement(QuestionBankEditor, { bankId: null }))).toBe('')
    const en = html(React.createElement(QuestionBankEditor, { bankId: 1 }))
    expect(en).toContain(t.t('l9.bank.loading'))
    expect(en).toContain(t.t('l9.bank.title'))
    const ar = html(React.createElement(QuestionBankEditor, { bankId: 1, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})

describe('CourseBankPinPanel', () => {
  it('renders nothing without a course, and states the pin rules for one', () => {
    expect(html(React.createElement(CourseBankPinPanel, { courseId: null }))).toBe('')
    const en = html(React.createElement(CourseBankPinPanel, { courseId: 1 }))
    expect(en).toContain(t.t('l9.bank.pin.title'))
    expect(en).toContain(t.t('l9.bank.loading'))
  })
})

describe('QuestionBankListPanel', () => {
  it('states what a bank is and mirrors in Arabic', () => {
    const en = html(React.createElement(QuestionBankListPanel, {}))
    expect(en).toContain(t.t('l9.bank.intro'))
    const ar = html(React.createElement(QuestionBankListPanel, { locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})

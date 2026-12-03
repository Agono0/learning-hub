/** The retake field and the wait sentence (ARE-033), rendered in both languages. */
import React, { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  ExamRetakeField,
  retakeWaitMinutes,
  retakeWaitText,
} from '../src/components/exam-profiles/ExamRetakeField'

const bind = (locale: string) => {
  const tr = createTranslator(locale)
  return (key: string, params?: Record<string, string | number>) => tr.t(key, params)
}
const en = bind('en')
const ar = bind('ar')

describe('ExamRetakeField', () => {
  const html = (policy: Parameters<typeof ExamRetakeField>[0]['policy'], t = en) =>
    renderToStaticMarkup(createElement(ExamRetakeField, { policy, onChange: () => {}, t }))

  it('shows only the choice when there is no rule', () => {
    const out = html(undefined)
    expect(out).toContain('Retakes')
    expect(out).toContain('No limit')
    expect(out).not.toContain('type="number"')
  })

  it('adds the hours input for a cooldown and the per-day input for a daily limit', () => {
    expect(html({ kind: 'cooldown', hours: 6 })).toContain('value="6"')
    expect(html({ kind: 'cooldown', hours: 6 })).toContain('Hours to wait')
    expect(html({ kind: 'max_per_day', perDay: 3 })).toContain('Sittings in 24 hours')
  })

  it('renders Arabic labels', () => {
    const out = html({ kind: 'cooldown', hours: 6 }, ar)
    expect(out).toContain('ساعات الانتظار')
    expect(out).not.toContain('exam.retake')
  })
})

describe('wait sentence', () => {
  it('speaks minutes under an hour and hours and minutes above', () => {
    expect(retakeWaitText(en, 30)).toBe('30 min')
    expect(retakeWaitText(en, 125)).toBe('2 h 5 min')
    expect(retakeWaitText(ar, 125)).toBe('2 س 5 د')
    expect(retakeWaitText(en, 0)).toBe('1 min')
  })

  it('reads the minutes only from the server refusal', () => {
    expect(
      retakeWaitMinutes({
        status: 429,
        code: 'exam_retake_wait',
        detail: { retryAfterMinutes: 42 },
      }),
    ).toBe(42)
    expect(
      retakeWaitMinutes({ status: 429, code: 'other', detail: { retryAfterMinutes: 42 } }),
    ).toBeNull()
    expect(retakeWaitMinutes(new Error('x'))).toBeNull()
  })
})

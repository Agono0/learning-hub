/**
 * The card schedule list, preview text and undo strip render in English and Arabic with the right
 * direction, the right plural forms, and the disabled states a new card needs (spec 10.68, 10.51).
 * Server render only; the headless Chrome check for clipping is described in the PR body.
 */
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CardScheduleList,
  PreviewBody,
  UndoStrip,
  schedulePreview,
} from '@/components/cards/CardScheduleStudio'

const cards = [
  { id: 1, preview: 'Capital of Egypt', state: 2, reps: 9, due: '2026-12-09T09:00:00.000Z' },
  { id: 3, preview: 'Newly added', state: 0, reps: 0, due: '2026-12-02T00:00:00.000Z' },
]

const list = (locale: string) => {
  const { t, locale: resolved } = createTranslator(locale)
  return renderToString(
    h(CardScheduleList, {
      cards,
      t,
      locale: resolved,
      offsetMinutes: 0,
      onSetDue: () => {},
      onForget: () => {},
    }),
  )
}

describe('the card list', () => {
  it('shows the state, the review count and the due day in English', () => {
    const html = list('en')
    expect(html).toContain('Review')
    expect(html).toContain('9 reviews')
    expect(html).toContain('Due Dec 9, 2026')
    expect(html).toContain('Set due date')
  })

  it('does not show a due day for a new card and disables both actions for it', () => {
    const html = list('en')
    const second = html.split('<li')[2] ?? ''
    expect(second).toContain('New')
    expect(second).not.toContain('Due ')
    expect((second.match(/disabled=""/g) ?? []).length).toBe(2)
  })

  it('renders Arabic labels', () => {
    const html = list('ar')
    expect(html).toContain('تحديد موعد الاستحقاق')
    expect(html).toContain('نسيان')
    expect(html).toContain('جديدة')
  })
})

describe('the preview text', () => {
  const render = (locale: string, preview: Parameters<typeof PreviewBody>[0]['preview']) => {
    const { t, locale: resolved } = createTranslator(locale)
    return renderToString(h(PreviewBody, { preview, t, locale: resolved, offsetMinutes: 0 }))
  }
  it('names the reviews and lapses a forget discards, with plurals', () => {
    expect(render('en', { kind: 'forget', reps: 1, lapses: 1 })).toContain(
      'discards 1 review and 1 lapse',
    )
    expect(render('en', { kind: 'forget', reps: 9, lapses: 2 })).toContain(
      'discards 9 reviews and 2 lapses',
    )
    expect(render('ar', { kind: 'forget', reps: 2, lapses: 1 })).toContain('مراجعتان')
  })

  it('says later, sooner and not due yet', () => {
    const base = {
      kind: 'setDue' as const,
      day: '2026-12-20',
      oldDue: '2026-12-09T09:00:00.000Z',
      newDue: '2026-12-20T00:00:00.000Z',
    }
    expect(render('en', { ...base, shiftDays: 11, pulledForward: false })).toContain(
      '11 days later',
    )
    expect(render('en', { ...base, shiftDays: -1, pulledForward: true })).toContain('1 day sooner')
    expect(render('en', { ...base, shiftDays: -4, pulledForward: true })).toContain('not due yet')
    expect(render('en', { ...base, shiftDays: 4, pulledForward: false })).not.toContain(
      'not due yet',
    )
  })
})

describe('the undo strip', () => {
  it('carries the message and an Undo button that disables while busy', () => {
    const { t } = createTranslator('en')
    const undo = { cardId: 1, message: 'Card forgotten.', before: {} as never, after: {} as never }
    const idle = renderToString(h(UndoStrip, { undo, busy: false, t, onUndo: () => {} }))
    const busy = renderToString(h(UndoStrip, { undo, busy: true, t, onUndo: () => {} }))
    expect(idle).toContain('Card forgotten.')
    expect(idle).not.toContain('disabled')
    expect(busy).toContain('disabled')
  })

  it('keeps the message and drops the control once the undo has been spent', () => {
    const { t } = createTranslator('en')
    const undo = {
      cardId: 1,
      message: 'Undone. The card is back as it was.',
      before: {} as never,
      after: {} as never,
    }
    const spent = renderToString(h(UndoStrip, { undo, busy: false, t }))
    expect(spent).toContain('Undone. The card is back as it was.')
    expect(spent).not.toContain('<button')
  })
})

describe('Arabic counts', () => {
  const { t } = createTranslator('ar')
  it('uses the right word for one, two, few, many and other, with no placeholder left', () => {
    const forms = [0, 1, 2, 5, 11, 100].map((count) => t('l6c.cs.reps', { count }))
    expect(forms[0]).toBe('لا مراجعات')
    expect(forms[1]).toBe('مراجعة واحدة')
    expect(forms[2]).toBe('مراجعتان')
    expect(forms[3]).toContain('مراجعات')
    expect(forms[4]).toContain('مراجعة')
    expect(new Set(forms).size).toBe(6)
    for (const text of forms) expect(text).not.toMatch(/[{}#]/)
    const lost = [0, 1, 2, 5, 11].map((n) => t('l6c.cs.forget.lost', { reps: n, lapses: n }))
    for (const text of lost) expect(text).not.toMatch(/[{}#]/)
    for (const days of [1, 2, 5, 11]) {
      const text = t('l6c.cs.setDue.later', { from: 'a', to: 'b', days })
      expect(text).not.toMatch(/[{}#]/)
    }
  })
})

describe('schedulePreview', () => {
  it('reads the front of a basic card, the text of a cloze and collapses whitespace', () => {
    expect(schedulePreview({ basic: { front: 'a \n  b', back: 'x' } })).toBe('a b')
    expect(schedulePreview({ cloze: { text: 'The {{c1::Nile}}' } })).toBe('The {{c1::Nile}}')
    expect(schedulePreview(null)).toBe('')
  })
})

/**
 * The ahead-session offer renders in English and Arabic with the right direction, states the price
 * before anything is graded, names the borrowed days, and carries the real Arabic plural forms
 * (spec 10.61 SAH-001). Server render only.
 */
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { AheadPanel, type AheadPanelState } from '@/components/review/ReviewAheadOffer'

const plan = (counts: number[], windowDays = 3): AheadPanelState => ({
  kind: 'plan',
  windowDays,
  days: counts.map((count, i) => ({ day: `2026-12-0${4 + i}`, count })),
  cards: counts.flatMap((count, i) =>
    Array.from({ length: count }, (_, k) => ({
      id: 100 + i * 10 + k,
      deckId: 1,
      front: `front ${i}-${k}`,
      due: `2026-12-0${4 + i}T09:00:00.000Z`,
      pulledDays: i + 1,
    })),
  ),
  price: {
    count: counts.reduce((a, b) => a + b, 0),
    windowDays,
    shortestPull: 1,
    longestPull: counts.length,
  },
})

const render = (state: AheadPanelState, locale: string, startHref?: string) => {
  const { t, dir } = createTranslator(locale)
  return stripIsolates(
    renderToString(h(AheadPanel, { state, dir, t, onWindowChange: () => {}, startHref })),
  )
}

describe('the offer', () => {
  it('states the price and names the borrowed days in English', () => {
    const html = render(plan([1, 2]), 'en')
    expect(html).toContain('Review ahead')
    expect(html).toContain('Borrowed days')
    expect(html).toContain('2026-12-04')
    expect(html).toContain('2026-12-05')
    expect(html).toContain('3 cards in the next 3 days')
    expect(html).toContain('one day shorter for every day pulled')
    expect(html).toContain('Start the ahead session')
    expect(html).toContain('dir="ltr"')
  })

  it('says the queue is not finished and how many cards are due', () => {
    const html = render({ kind: 'blocked', dueCount: 7 }, 'en')
    expect(html).toContain('Today’s queue is not finished')
    expect(html).toContain('7 cards due today')
    expect(html).not.toContain('Start the ahead session')
  })

  it('uses the singular for one card', () => {
    expect(render({ kind: 'blocked', dueCount: 1 }, 'en')).toContain('1 card due today')
  })
})

describe('Arabic', () => {
  it('renders right to left with Arabic labels', () => {
    const html = render(plan([1, 2]), 'ar')
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('المراجعة المبكرة')
    expect(html).toContain('الأيام المسحوبة')
    expect(html).toContain('ابدأ جلسة المراجعة المبكرة')
  })

  it('carries one, two, few and many forms for the card count', () => {
    expect(render({ kind: 'blocked', dueCount: 1 }, 'ar')).toContain('بطاقة واحدة مستحقة اليوم')
    expect(render({ kind: 'blocked', dueCount: 2 }, 'ar')).toContain('بطاقتان مستحقتان اليوم')
    expect(render({ kind: 'blocked', dueCount: 3 }, 'ar')).toContain('3 بطاقات مستحقة اليوم')
    expect(render({ kind: 'blocked', dueCount: 11 }, 'ar')).toContain('11 بطاقة مستحقة اليوم')
  })

  it('carries one, two and few forms on the day rows', () => {
    const html = render(plan([1, 2, 3]), 'ar')
    expect(html).toContain('بطاقة واحدة')
    expect(html).toContain('بطاقتان')
    expect(html).toContain('3 بطاقات')
  })

  it('leaves no placeholder behind in either locale', () => {
    for (const locale of ['en', 'ar']) {
      for (const state of [
        plan([1, 2]),
        { kind: 'blocked', dueCount: 4 } as AheadPanelState,
        { kind: 'refused', reason: 'bad_window', windowDays: 0 } as AheadPanelState,
        { kind: 'refused', reason: 'nothing_ahead', windowDays: 3 } as AheadPanelState,
        { kind: 'loading' } as AheadPanelState,
        { kind: 'error' } as AheadPanelState,
      ]) {
        const html = render(state, locale)
        expect(html).not.toMatch(/\{[a-zA-Z]+\}/)
        expect(html).not.toContain('l6x.ahead.')
      }
    }
  })
})

describe('Start hands the chosen cards to the review screen', () => {
  it('links to the review screen with the chosen ids, in the order they were shown', () => {
    const state = plan([1, 2])
    const html = render(state, 'en', '/review?cardIds=100,110,111')
    expect(html).toContain('href="/review?cardIds=100,110,111"')
    expect(html).toContain('Start the ahead session')
    // The ids in the link are the plan's cards, in plan order.
    expect(state.kind === 'plan' && state.cards.map((c) => c.id)).toEqual([100, 110, 111])
  })

  it('disables Start and says why when the window holds more cards than one session takes', () => {
    const html = render(plan([2]), 'en')
    expect(html).not.toContain('href="/review?cardIds=')
    expect(html).toContain('more than one session takes')
    expect(html).toMatch(/disabled/)
  })

  it('states the same limit in Arabic', () => {
    const html = render(plan([2]), 'ar')
    expect(html).toContain('أكثر من جلسة واحدة')
    expect(html).not.toContain('href="/review?cardIds=')
  })
})

describe('refusals are stated, not swallowed', () => {
  it('names an out-of-bounds window and an empty window in both locales', () => {
    expect(render({ kind: 'refused', reason: 'bad_window', windowDays: 0 }, 'en')).toContain(
      'whole number of days from 1 to 7',
    )
    expect(render({ kind: 'refused', reason: 'nothing_ahead', windowDays: 3 }, 'ar')).toContain(
      'لا شيء في تلك الأيام',
    )
  })

  it('offers the window control in every non-loading state', () => {
    const html = render({ kind: 'refused', reason: 'nothing_ahead', windowDays: 3 }, 'en')
    expect(html).toContain('Days ahead')
    expect(html).toContain('Between 1 and 7 days.')
  })
})

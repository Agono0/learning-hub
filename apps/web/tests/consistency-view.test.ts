import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ConsistencyView } from '@/components/consistency/ConsistencyView'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { formatNumber } from '@learning-hub/core/i18n/format-options'

/**
 * The screen is rendered to markup here the way the repo tests other views: no
 * browser, no jsdom. The stand-in browser harness under tests/render/ measures
 * layout; this asserts the content that has to be right in both languages.
 */

const today = '2026-12-04'

function shift(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d! + n)).toISOString().slice(0, 10)
}

function ledger(current: number) {
  const days = []
  for (let back = 20; back >= 0; back -= 1) {
    const date = shift(today, -back)
    const mark: 'counted' | 'open' | 'missed' =
      back === 0 ? 'open' : back <= current ? 'counted' : 'missed'
    days.push({
      date,
      weekday: new Date(`${date}T00:00:00Z`).getUTCDay() || 7,
      mark,
      active: mark === 'counted',
    })
  }
  const counts = { counted: 0, frozen: 0, amulet: 0, paused: 0, rest: 0, open: 0, missed: 0 }
  for (const d of days) counts[d.mark as keyof typeof counts] += 1
  return {
    days,
    current,
    best: 9,
    freezesLeft: 1,
    freezesUsed: [],
    brokenOn: null,
    standing: { kind: 'counted' as const },
    counts,
  }
}

function report(current = 3) {
  const l = ledger(current)
  return {
    ok: true as const,
    today,
    window: { days: 21, from: shift(today, -20), to: today },
    sources: [
      { id: 'reviews' as const, activeDays: current, ledger: l },
      { id: 'focus' as const, activeDays: 2, ledger: ledger(2) },
      { id: 'habits' as const, activeDays: 1, ledger: ledger(1) },
    ],
    combined: { activeDays: current, ledger: l, line: { current, breaksAfter: today } },
    recorded: { current: 5, best: 9, lastActiveDate: today, freezes: 1, weekendAmulet: false },
    reconciliation: {
      agrees: false,
      recorded: 5,
      fromHistory: current,
      difference: 5 - current,
      kind: 'record-ahead' as const,
      note: '',
    },
    pauses: [],
  }
}

describe('ConsistencyView markup', () => {
  it('renders every day of the window with an accessible label', () => {
    const html = renderToStaticMarkup(
      createElement(ConsistencyView, { report: report(), locale: 'en' }),
    )
    const cells = html.match(/aria-label="\d{4}-\d{2}-\d{2}: /g) ?? []
    // three sources plus the combined grid
    expect(cells.length).toBe(21 * 4)
  })

  it('says the count and the noun in English', () => {
    const html = renderToStaticMarkup(
      createElement(ConsistencyView, { report: report(3), locale: 'en' }),
    )
    expect(html).toContain('days streak')
    expect(html).toContain('3 days in a row')
    expect(html).toContain('Your streak says 5, but only 3 days of activity are recorded')
  })

  it('uses the Arabic plural forms and mirrors the document', () => {
    const html = renderToStaticMarkup(
      createElement(ConsistencyView, { report: report(3), locale: 'ar' }),
    )
    expect(html).toContain('dir="rtl"')
    // Each number in this sentence is an isolated run; the marks are correct, so the assertions on
    // the counted lines strip them and compare the words.
    const text = stripIsolates(html)
    // The digits come from the app's formatter, not from this file: an Arabic base language with no
    // numeral preference stored means Arabic-Indic (resolveNumberingSystem), and typing a Latin
    // digit here would pin the bug this asserts is gone.
    const digit = (n: number) => formatNumber(n, 'ar')
    expect(text).toContain('أيام متتابعة')
    expect(text).toContain(`${digit(3)} أيام متتابعة`)
    expect(text).toContain(`سلسلتك تقول ${digit(5)}`)
    expect(text).toContain(`${digit(3)} أيام فقط`)
  })

  it('switches Arabic to the two and many forms for those counts', () => {
    const two = renderToStaticMarkup(
      createElement(ConsistencyView, { report: report(2), locale: 'ar' }),
    )
    const many = renderToStaticMarkup(
      createElement(ConsistencyView, { report: report(11), locale: 'ar' }),
    )
    expect(two).toContain('يومان متتابعان')
    expect(many).toContain('يومًا متتابعًا')
  })

  it('leaves no unexpanded placeholder in either language', () => {
    for (const locale of ['en', 'ar'] as const) {
      for (const n of [0, 1, 2, 3, 11, 100]) {
        const html = renderToStaticMarkup(
          createElement(ConsistencyView, { report: report(n), locale: locale }),
        )
        expect(html, `${locale} n=${n}`).not.toMatch(/\{[a-zA-Z]+\}/)
        expect(html, `${locale} n=${n}`).not.toContain('NaN')
      }
    }
  })
})

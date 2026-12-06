/**
 * The review heatmap's year strip in English and in Arabic (lane-09).
 *
 * What is pinned here: the strip renders its own copy in both languages, with no raw `s4.el.rh.*`
 * key on screen; and when the strip is wider than its box, the scroll hint appears in the language
 * the member chose. Layout is not real in happy-dom, so the widths are stubbed: the hint is shown
 * whichever way the stubbed scroll position lands (at the newest end or the oldest), so the check
 * does not depend on whether this engine stores scrollLeft.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

const PAYLOAD = {
  range: 'year',
  today: '2026-12-05',
  from: '2025-12-07',
  to: '2026-12-05',
  days: [
    { day: '2026-12-04', count: 3 },
    { day: '2026-11-20', count: 1 },
  ],
  summary: {
    total: 4,
    activeDays: 2,
    longestRun: 1,
    currentStreak: 1,
    busiestDay: { day: '2026-12-04', count: 3 },
  },
  history: { firstDay: '2025-11-20', daysWithReviews: 2 },
}

let locale: 'en' | 'ar' = 'en'
let numerals: 'auto' | 'arab' = 'auto'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator(locale, { en: laneEn, ar: laneAr }, { numerals }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => locale }))
// Digits follow the numeral preference, like the real formatters: `auto` is Latin, `arab` is not.
const digits = (text: string) =>
  numerals === 'arab'
    ? text.replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)))
    : text

vi.mock('@/lib/format', () => ({
  useAppFormatters: () => ({
    number: (value: number) => digits(String(value)),
    minutes: (value: number) => digits(String(value)),
    date: (value: Date) => digits(value.toISOString().slice(0, 10)),
  }),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve(PAYLOAD),
}))

import { ReviewHeatmap } from '../../src/components/analytics/ReviewHeatmap'

function renderHeatmap() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReviewHeatmap />
    </QueryClientProvider>,
  )
}

const WIDE = 1000
const BOX = 400

beforeEach(() => {
  window.localStorage.removeItem('lh-review-heatmap-range')
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get: () => WIDE,
  })
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => BOX,
  })
})

afterEach(() => {
  cleanup()
  locale = 'en'
  numerals = 'auto'
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).scrollWidth
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth
})

describe('review heatmap year strip copy', () => {
  it('renders the English strip and its scroll hint', async () => {
    locale = 'en'
    renderHeatmap()
    expect(await screen.findByTestId('review-heatmap-strip')).toBeTruthy()
    await waitFor(() => {
      expect(screen.getByTestId('review-heatmap-hint').textContent).toMatch(
        /Scroll sideways to see earlier weeks/,
      )
    })
    expect(document.body.textContent ?? '').not.toMatch(/s4\.el\.rh\./)
  })

  it('renders the Arabic strip and its scroll hint in Arabic', async () => {
    locale = 'ar'
    renderHeatmap()
    expect(await screen.findByTestId('review-heatmap-strip')).toBeTruthy()
    await waitFor(() => {
      expect(screen.getByTestId('review-heatmap-hint').textContent).toMatch(/لرؤية أسابيع أقدم/)
    })
    expect(document.body.textContent ?? '').not.toMatch(/s4\.el\.rh\./)
    expect(document.body.textContent ?? '').not.toMatch(/Scroll sideways/)
  })

  it("gives the picture label its week count in the reader's digits", async () => {
    locale = 'ar'
    numerals = 'arab'
    const { container } = renderHeatmap()
    const label = await waitFor(() => {
      const img = container.querySelector('[data-testid="review-heatmap"] [role="img"]')
      if (!img) throw new Error('no picture label yet')
      return img.getAttribute('aria-label') ?? ''
    })
    // The count used to be written into the catalog as "53", so it stayed Latin while the dates
    // beside it followed the preference.
    expect(label).toMatch(/[٠-٩]/)
    expect(label).not.toMatch(/[0-9]/)
  })
})

/**
 * The review heatmap's month and week views (lane-10). Each day is reachable by a screen reader as
 * its date and count, and the month and week grids are a group of days rather than one picture.
 * The year view stays one picture. Future days are read as their date alone. English and Arabic.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatDate, formatNumber } from '@learning-hub/core'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const env = vi.hoisted(() => ({ locale: 'en' as 'en' | 'ar', calls: [] as string[] }))

const WINDOWS: Record<string, { from: string; to: string }> = {
  year: { from: '2026-01-05', to: '2026-12-05' },
  month: { from: '2026-12-01', to: '2026-12-31' },
  week: { from: '2026-11-30', to: '2026-12-06' },
}

vi.mock('@/lib/transport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/transport')>()),
  apiGet: async (_path: string, query?: Record<string, string | number | undefined>) => {
    const range = String(query?.range ?? 'year')
    env.calls.push(range)
    const window = WINDOWS[range] ?? WINDOWS.year
    return {
      range,
      today: '2026-12-05',
      from: window.from,
      to: window.to,
      days: [
        { day: '2026-12-05', count: 3 },
        { day: '2026-12-02', count: 1 },
      ],
      summary: {
        total: 4,
        activeDays: 2,
        longestRun: 1,
        currentStreak: 1,
        busiestDay: { day: '2026-12-05', count: 3 },
      },
      history: { firstDay: '2026-12-02', daysWithReviews: 2 },
    }
  },
}))

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => {
    const { t, dir, locale } = createTranslator(env.locale)
    return { t, dir, locale }
  },
}))

vi.mock('@/lib/format', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/format')>()),
  useAppFormatters: () => ({
    locale: env.locale,
    number: (n: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(n, env.locale, options, 'auto'),
    date: (d: Date, options?: Intl.DateTimeFormatOptions) =>
      formatDate(d, env.locale, { calendar: 'gregory', ...options }, 'auto'),
  }),
}))

import { ReviewHeatmap } from '../../src/components/analytics/ReviewHeatmap'

/** A day key in the form the panel prints: the reader's date, in the reader's digits. */
const arabicDay = (day: string): string => {
  const [year, month, date] = day.split('-').map(Number)
  return formatDate(
    new Date(year, month - 1, date),
    'ar',
    { calendar: 'gregory', day: 'numeric', month: 'short', year: 'numeric' },
    'auto',
  )
}

const STORAGE_KEY = 'lh-review-heatmap-range'

const renderHeatmap = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReviewHeatmap />
    </QueryClientProvider>,
  )
}

/** Waits for the grid to draw, then returns the day cell for a given day key. */
const waitForDay = async (container: HTMLElement, day: string) =>
  (await waitFor(() => {
    const el = container.querySelector<HTMLElement>(`[data-day="${day}"]`)
    if (!el) throw new Error(`no cell for ${day} yet`)
    return el
  })) as HTMLElement

describe('ReviewHeatmap month and week views', () => {
  beforeEach(() => {
    window.localStorage.clear()
    env.calls.length = 0
  })

  afterEach(() => {
    cleanup()
  })

  it('reads each month day with its date and count, in English', async () => {
    env.locale = 'en'
    window.localStorage.setItem(STORAGE_KEY, 'month')
    const { container } = renderHeatmap()

    const cell = await waitForDay(container, '2026-12-05')
    const label = cell.querySelector('.sr-only')
    // The date a reader hears is the reader's date, not the key the grid stores.
    expect(stripIsolates(label?.textContent ?? '')).toBe('Dec 5, 2026: 3 reviews')

    const group = container.querySelector('[data-testid="review-heatmap"] [role="group"]')
    expect(group).not.toBeNull()
    expect(stripIsolates(group?.getAttribute('aria-label') ?? '')).toContain(
      'Review activity for the month',
    )
    expect(container.querySelector('[data-testid="review-heatmap"] [role="img"]')).toBeNull()
  })

  it('reads each week day with its date and count, in Arabic', async () => {
    env.locale = 'ar'
    window.localStorage.setItem(STORAGE_KEY, 'week')
    const { container } = renderHeatmap()

    const cell = await waitForDay(container, '2026-12-02')
    const expected = stripIsolates(
      createTranslator('ar').t('s4.el.rh.cell', { date: arabicDay('2026-12-02'), count: 1 }),
    )
    expect(stripIsolates(cell.querySelector('.sr-only')?.textContent ?? '')).toBe(expected)

    const group = container.querySelector('[data-testid="review-heatmap"] [role="group"]')
    const expectedAria = stripIsolates(
      createTranslator('ar').t('s4.el.rh.aria.week', {
        from: arabicDay('2026-11-30'),
        to: arabicDay('2026-12-06'),
      }),
    )
    expect(stripIsolates(group?.getAttribute('aria-label') ?? '')).toBe(expectedAria)

    // Nothing on screen may be a day key: an Arabic reader gets an Arabic date, not `2026-12-02`.
    expect(container.textContent ?? '').not.toMatch(/\d{4}-\d{2}-\d{2}/)
    expect(group?.getAttribute('aria-label') ?? '').not.toMatch(/\d{4}-\d{2}-\d{2}/)
  })

  it('reads a future week day as its date alone', async () => {
    env.locale = 'en'
    window.localStorage.setItem(STORAGE_KEY, 'week')
    const { container } = renderHeatmap()

    const future = await waitForDay(container, '2026-12-06')
    expect(stripIsolates(future.querySelector('.sr-only')?.textContent ?? '')).toBe('Dec 6, 2026')
  })

  it('keeps the year view as one picture', async () => {
    env.locale = 'en'
    const { container } = renderHeatmap()

    await waitForDay(container, '2026-12-05')
    expect(container.querySelector('[data-testid="review-heatmap"] [role="img"]')).not.toBeNull()
    expect(container.querySelector('[data-testid="review-heatmap"] [role="group"]')).toBeNull()
    expect(env.calls).toContain('year')
  })
})

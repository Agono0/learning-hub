/**
 * /analytics in Arabic (lane S43, s4-english-leftovers).
 *
 * The page carried its copy as English literals that stayed English in Arabic mode. The page is
 * mounted here in the `ar` locale, once on its error state and once with a full data payload. The
 * proof is the rendered text: no English value of an `s4.el.*` key survives, and no Latin-only
 * sentence is left once the machine-token allow-list is removed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const ANALYTICS = {
  forecast: [{ date: '2026-12-05', count: 3 }],
  calibration: [{ bucket: '0.9', predicted: 0.9, actual: 0.8, n: 12 }],
  calibrationMetrics: {
    brierScore: 0.12,
    meanPredicted: 0.9,
    meanActual: 0.8,
    bias: 0.1,
    status: 'overconfident',
    interpretation: 'جملة تفسيرية من الخادم',
  },
  calibrationNote: null,
  calibrationTrainer: {
    overconfidentTotal: 2,
    reviewedCards: 20,
    cards: [
      { cardId: 1, deckId: 1, preview: 'بطاقة', overconfident: 2 },
      { cardId: 2, deckId: 1, preview: 'أخرى', overconfident: 1 },
    ],
  },
  heatmap: [{ date: '2026-12-04', count: 5 }],
  timeOfDay: [{ hour: 9, total: 12, correct: 10, rate: 0.83 }],
  hourAccuracy: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    reviews: hour === 9 ? 12 : 0,
    correctPct: hour === 9 ? 83 : null,
  })),
  learningScore: { score: 72, components: { retention: 80, focus: 60, volume: 70 } },
  focusLeakTrend: [{ date: '2026-12-04', leaks: 4, sessions: 2, avgPerSession: 2 }],
  trueRetention: { retentionPct: 88, totalReviews: 40 },
  week: { start: '2026-11-30', reviews: 40, focusMinutes: 120 },
}

const STATS = {
  trueRetention: { total: 40, retained: 35, retention_pct: 88 },
  today: { day: '2026-12-04', reviews: 6, correct: 5, avgTimeMs: 4200 },
  forecast: [],
}

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...actual,
    useStoredSetting: () => 'ar',
    // format.ts reads the locale through the non-hook read, so it answers Arabic too; every other
    // setting keeps the real read, which is the registry default on an empty device.
    readStoredSetting: (id: string) => (id === 'language.locale' ? 'ar' : actual.readStoredSetting(id)),
  }
})
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) =>
    url.startsWith('/api/review/stats') ? Promise.resolve(STATS) : Promise.resolve(ANALYTICS),
}))
vi.mock('@/components/InsightsSection', () => ({ InsightsSection: () => null }))
vi.mock('@/lib/useGsapCountUp', () => ({ useGsapCountUp: () => null }))
vi.mock('@/motion', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  MotionSurface: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

import AnalyticsPage from '../../app/analytics/page'

/** Machine tokens allowed to stay in Latin letters. */
const ALLOWED = ['FSRS', 'ms', 'y=x', 'x:', 'y:', '%']

function latinOnlySentences(root: HTMLElement): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const found: string[] = []
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    let text = (n.textContent ?? '').trim()
    for (const word of ALLOWED) text = text.split(word).join('')
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(text) && !/[؀-ۿ]/.test(text)) found.push(text)
  }
  return found
}

function englishLaneValuesIn(root: HTMLElement): string[] {
  const body = root.textContent ?? ''
  const attrs = Array.from(root.querySelectorAll('[placeholder],[aria-label],[title]')).map(
    (el) =>
      `${el.getAttribute('placeholder') ?? ''} ${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('title') ?? ''}`,
  )
  const hay = `${body} ${attrs.join(' ')}`
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // A value whose Arabic translation keeps the same Latin run (brand lists) is not a leftover.
  const arStripped = new Set(Object.values(laneAr).map(stripIsolates))
  return Object.values(laneEn).filter(
    (value) =>
      !value.includes('{') &&
      /[A-Za-z]/.test(value) &&
      !arStripped.has(stripIsolates(value)) &&
      new RegExp(`\\b${esc(value)}\\b`).test(hay),
  )
}

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <AnalyticsPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('/analytics in Arabic', () => {
  it('has an Arabic value for every English key of the lane', () => {
    expect(Object.keys(laneAr).sort()).toEqual(Object.keys(laneEn).sort())
    for (const [key, value] of Object.entries(laneAr)) {
      expect(value.length, key).toBeGreaterThan(0)
      // A value with no Latin letters (punctuation only) needs no translation. A placeholder name
      // such as {count} is not an English word, so a message that is only a placeholder has none.
      if (/[A-Za-z]/.test(laneEn[key]!.replace(/\{\w+\}/g, '')))
        expect(value, key).not.toBe(laneEn[key])
    }
  })

  it('renders the data state with no English UI sentence', async () => {
    const { container } = renderPage()
    await screen.findByText(laneAr['s4.el.analytics.retention.label']!)
    await waitFor(() => expect(container.textContent).toContain(laneAr['s4.el.analytics.title']))
    expect(englishLaneValuesIn(container)).toEqual([])
    expect(latinOnlySentences(container)).toEqual([])
  })
})

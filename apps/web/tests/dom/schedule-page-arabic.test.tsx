/**
 * /schedule in an Arabic session renders Arabic, not English literals.
 *
 * The route painted its whole page in English — header, tray, day badges, block
 * labels and session states — while the app around it was Arabic. This pins the
 * Arabic frame twice: the page renders from the catalog (so a literal that comes
 * back into the page fails here), and every value in the Arabic lane is Arabic
 * rather than the English sentence copied across (so a key that goes back to
 * English fails here too).
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ar as scheduleAr } from '@learning-hub/core/i18n/catalogs/lanes/t1-schedule-page.ar'
import { en as scheduleEn } from '@learning-hub/core/i18n/catalogs/lanes/t1-schedule-page'

vi.mock('@/lib/use-app-translator', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/use-app-translator')>()
  const { createTranslator } = await import('@learning-hub/core/i18n')
  const { ar } = await import('@learning-hub/core/i18n/catalogs/lanes/t1-schedule-page.ar')
  const { en } = await import('@learning-hub/core/i18n/catalogs/lanes/t1-schedule-page')
  const tr = createTranslator('ar', { en: { ...en }, ar: { ...ar } })
  return { ...actual, useAppTranslator: () => tr }
})

import SchedulePage from '../../app/schedule/page'

function renderPage(): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>(() => {})),
  )
  return renderToString(
    React.createElement(QueryClientProvider, { client: qc }, React.createElement(SchedulePage)),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const ARABIC = /[\u0600-\u06FF]/

describe('/schedule in Arabic', () => {
  it('renders the page shell in Arabic, with no English literal left in it', () => {
    const html = renderPage()
    // The header, the day-start line and the tray are the frame a reader sees
    // before any data lands; all three come from the catalog now.
    expect(html).toContain(scheduleAr['t1s.page.title']!)
    expect(html).toContain('من إمبارح')
    expect(html).toContain('يوم الدراسة بيبدأ')
    expect(html).toContain('مش مجدولة')
    expect(html).toContain(scheduleAr['t1s.tray.empty']!)
    // Nothing English survives: not the old title, not the old subtitle, not the
    // tray sentence the page used to hard-code.
    expect(html).not.toContain('Unscheduled')
    expect(html).not.toContain('Yesterday and the next')
    expect(html).not.toContain('a study day starts')
    expect(html).not.toContain('Every open task has a day')
    // No raw dotted key is painted in either language.
    expect(html).not.toMatch(/t1s\.[a-zA-Z]+/)
  })

  it('carries an Arabic value for every English key, in Arabic letters', () => {
    const english = Object.keys(scheduleEn)
    expect(Object.keys(scheduleAr).sort()).toEqual(english.sort())
    for (const key of english) {
      const value = scheduleAr[key]!
      expect(value, key).not.toBe(scheduleEn[key])
      expect(value, key).toMatch(ARABIC)
    }
  })

  it('gives every count-bearing key all six Arabic plural categories', () => {
    const counts = Object.entries(scheduleEn).filter(([, value]) => value.includes(', plural,'))
    expect(counts.length).toBeGreaterThan(0)
    for (const [key] of counts) {
      const value = scheduleAr[key]!
      for (const category of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(value, `${key} is missing ${category}`).toContain(`${category} {`)
      }
    }
  })
})

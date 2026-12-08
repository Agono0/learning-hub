/**
 * The tonight panel speaks the reader's language.
 *
 * The panel carried its title, the build button, five field labels, three aria names, both empty
 * states, the failure callout and the unit words its numbers are read with, all as English literals
 * inside a page that may be Arabic. It also forced `dir="ltr"` on the whole Panel, which mirrors the
 * box even when the copy is translated, so the direction now sits on the clock-and-card-id span only.
 *
 * The model's own output (stage names, assumption sentences, the advisory note) is the engine's
 * text and is out of this file's scope.
 *
 * Run locally on 2026-12-08 against main's catalogs, with the rest of the Arabic DOM suite; the PR
 * body names the pass count.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { TonightConsolidationPanel } from '../../src/components/TonightConsolidationPanel'
import { ar as sleepAr } from '@learning-hub/core/i18n/catalogs/lanes/l12-sleep-consolidation.ar'
import { en as sleepEn } from '@learning-hub/core/i18n/catalogs/lanes/l12-sleep-consolidation'
import { ar as weekAr } from '@learning-hub/core/i18n/catalogs/lanes/l11b-weekly-pattern.ar'
import { en as weekEn } from '@learning-hub/core/i18n/catalogs/lanes/l11b-weekly-pattern'

vi.mock('@/lib/transport', () => ({
  apiSend: vi.fn(async () => ({ plan: null })),
}))

vi.mock('@/lib/write-failure', () => ({
  reportWriteFailure: vi.fn(),
}))

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TonightConsolidationPanel />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the panel title and the build control in Arabic', () => {
  renderPanel()

  expect(screen.getByText(sleepAr['l12.sleep.title'])).toBeTruthy()
  expect(screen.getByText(sleepAr['l12.sleep.build'])).toBeTruthy()

  const text = document.body.textContent ?? ''
  expect(text).not.toContain(sleepEn['l12.sleep.title'])
  expect(text).not.toContain(sleepEn['l12.sleep.build'])
})

it('names every sleep-profile field in Arabic, on screen and to a screen reader', () => {
  renderPanel()

  for (const key of [
    'l12.sleep.field.bedtime',
    'l12.sleep.field.wake',
    'l12.sleep.field.chronotype',
    'l12.sleep.field.debt',
  ] as const) {
    expect(screen.getByText(sleepAr[key])).toBeTruthy()
    expect(screen.queryByText(sleepEn[key])).toBeNull()
  }

  for (const key of [
    'l11b.consolidation.chronotype.aria',
    'l11b.consolidation.sleepDebt.aria',
    'l11b.consolidation.maxDb.aria',
  ] as const) {
    expect(screen.getByLabelText(weekAr[key])).toBeTruthy()
    // An English accessible name on an Arabic control is the defect this test exists to catch.
    expect(screen.queryByLabelText(weekEn[key])).toBeNull()
  }
})

it('says the empty state in Arabic and leaves the English sentence absent', () => {
  renderPanel()

  expect(screen.getByText(sleepAr['l12.sleep.empty.title'])).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).toContain(sleepAr['l12.sleep.empty.body'])
  expect(text).not.toContain(sleepEn['l12.sleep.empty.title'])
  expect(text).not.toContain(sleepEn['l12.sleep.empty.body'])
})

it('does not pin the whole panel to left-to-right', () => {
  const { container } = renderPanel()

  // A section-level dir="ltr" mirrors the box around translated copy; only the Latin formula keeps it.
  const panel = container.querySelector('[dir="ltr"]')
  if (panel) {
    const text = panel.textContent ?? ''
    expect(text).not.toContain(sleepAr['l12.sleep.title'])
  }
})

/**
 * The HUD says "pacer active" only while the pacer is running (physiology page).
 *
 * The page passed `isBreathingActive={true}` as a constant, so opening the coherence tab told the
 * person a breathing session was on, and offered "adjust pacer" before anything had started. The
 * studio now reports its own run state and the HUD follows it. Remove the report (pass `true` again)
 * and the first assertion fails: "Prime Focus" is gone before Begin is pressed.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

vi.mock('@/lib/transport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/transport')>()),
  apiGet: () =>
    Promise.resolve({
      history: [],
      insights: {
        sleep: {
          shortSleepMean: null,
          restMean: null,
          deltaPct: null,
          nShort: 0,
          nRest: 0,
          insight: '',
        },
        exercise: { hoursAfterLearning: null, nudge: '' },
        caffeine: { cutoffHour: 14 },
        arousal: { value: null, zone: '', advice: '' },
      },
      bedtimeHour: 23,
    }),
  apiSend: () => Promise.resolve({}),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/physiology',
  useSearchParams: () => new URLSearchParams(''),
}))

import PhysiologyPage from '../../app/physiology/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PhysiologyPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('the cardiac HUD and the pacer', () => {
  it('offers the pacer before it starts and adjusts it only once it runs', () => {
    mount()
    fireEvent.click(screen.getByRole('button', { name: /Coherence & Pacer Studio/i }))

    expect(screen.getByText(t('s54.cardiac.prime-focus'))).toBeTruthy()
    expect(screen.queryByText(t('s54.cardiac.adjust-pacer'))).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: t('s61.coherence.begin') }))

    expect(screen.getByText(t('s54.cardiac.adjust-pacer'))).toBeTruthy()
    expect(screen.queryByText(t('s54.cardiac.prime-focus'))).toBeNull()
  })
})

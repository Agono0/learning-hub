/**
 * The night guard does not interrupt a running session (planner rule 1).
 *
 * The page handed the sheet `sessionRunning={false}`, so the rule could never fire: the guard is
 * shown past the stop time, and a session running at that moment is exactly who it must not
 * interrupt. The page now reads the one global timer. Remove that read and the second case fails:
 * the guard shows while a block is focusing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { idleTimerState, type FocusTimerState } from '@learning-hub/core/focus-timer'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

const timer = vi.hoisted(() => ({ state: null as unknown as FocusTimerState }))

vi.mock('@/lib/use-global-timer', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/use-global-timer')>()),
  useGlobalTimer: () => ({
    state: timer.state,
    remaining: 0,
    clock: '00:00',
    phaseLabel: '',
    plannedMinutes: 25,
    task: null,
    leaks: 0,
  }),
  // The page reads the timer through the optional hook, so it can render where nothing provides
  // one. Both hooks answer from the same state here: this case is about the guard, not about
  // whether a provider is mounted.
  useOptionalGlobalTimer: () => ({
    state: timer.state,
    remaining: 0,
    clock: '00:00',
    phaseLabel: '',
    plannedMinutes: 25,
    task: null,
    leaks: 0,
  }),
}))

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({}),
  apiSend: () => Promise.resolve({}),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/planner',
  useSearchParams: () => new URLSearchParams(''),
}))

import PlannerPage from '../../app/planner/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PlannerPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  // 23:45 local: past the guard's default 23:30 stop time, so the guard has something to say.
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 5, 1, 23, 45, 0))
  timer.state = idleTimerState()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the planner night guard and a running session', () => {
  it('warns past the stop time when nothing is running', async () => {
    mount()
    expect(await screen.findByText(t('planner.day.guardTitle'))).toBeTruthy()
  })

  it('stays out of the way while a focus block is running', async () => {
    timer.state = { ...idleTimerState(), phase: 'focusing' }
    mount()
    // The page has rendered (its header is there) and the guard is not.
    expect(await screen.findByText(t('pln.page.title'))).toBeTruthy()
    expect(screen.queryByText(t('planner.day.guardTitle'))).toBeNull()
  })
})

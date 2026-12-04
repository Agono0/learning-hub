// @vitest-environment happy-dom
/** The strip's rows over a stubbed second fetch (F17), and the suggestion's three states (F18). */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  act,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { usePlanRows, type PlanBlockRow } from '@/lib/focus-plan'
import { FocusPlanSuggestion } from '@/components/focus/FocusPlanStrip'
import { createAppTranslator } from '@/lib/app-translator'

const net = vi.hoisted(() => ({ sessions: [] as unknown[] }))
vi.mock('@/lib/transport', async (importActual) => {
  const actual = await importActual<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: vi.fn(async () => ({ sessions: net.sessions })) }
})

const row = (id: number, label: string): PlanBlockRow => ({
  id,
  date: '2026-12-04',
  startMinute: id * 60,
  endMinute: id * 60 + 45,
  minutes: 45,
  label,
})
const now = new Date(2026, 11, 4, 9, 30)
const past = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    startedAt: new Date(2026, 10, 10 + i, 9, 5).toISOString(),
    plannedMinutes: 30,
    taskLabel: 'Deep work',
  }))
const t = createAppTranslator('en', 'latn').t
const wrap = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  )

beforeEach(() => {
  window.localStorage.clear()
  net.sessions = []
})
afterEach(cleanup)

describe('the plan rows over a second fetch', () => {
  it('removes a deleted block and notes the change', () => {
    const a = row(1, 'A')
    const b = row(2, 'B')
    const { result, rerender } = renderHook(({ f }) => usePlanRows(f, false, 'task'), {
      initialProps: { f: [a, b] as readonly PlanBlockRow[] },
    })
    expect(result.current.changed).toBe(false)
    act(() => rerender({ f: [b] }))
    expect(result.current.rows).toEqual([b])
    expect(result.current.changed).toBe(true)
  })
})

describe('the suggestion line', () => {
  it('shows one line with its basis, and accepting only prefills', async () => {
    net.sessions = past(6)
    const onAccept = vi.fn()
    wrap(
      <FocusPlanSuggestion
        t={t}
        userScope="u1"
        dayHasAnyBlock={false}
        onAccept={onAccept}
        now={now}
      />,
    )
    await waitFor(() => expect(screen.getByTestId('focus-suggestion-line')).toBeTruthy())
    expect(screen.getByTestId('focus-suggestion-line').textContent).toContain('30 min on Deep work')
    expect(screen.getByTestId('focus-suggestion-basis').textContent).toContain('6 sessions')
    fireEvent.click(screen.getByText('Use this'))
    expect(onAccept).toHaveBeenCalledWith({ minutes: 30, task: 'Deep work' })
  })

  it('two ignores hide it for good', async () => {
    net.sessions = past(6)
    const ui = (
      <FocusPlanSuggestion
        t={t}
        userScope="u1"
        dayHasAnyBlock={false}
        onAccept={() => {}}
        now={now}
      />
    )
    const first = wrap(ui)
    await waitFor(() => screen.getByText('Not now'))
    fireEvent.click(screen.getByText('Not now'))
    expect(screen.queryByTestId('focus-suggestion')).toBeTruthy()
    first.unmount()
    wrap(ui)
    await waitFor(() => screen.getByText('Not now'))
    fireEvent.click(screen.getByText('Not now'))
    expect(screen.queryByTestId('focus-suggestion')).toBeNull()
    cleanup()
    wrap(ui)
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByTestId('focus-suggestion')).toBeNull()
  })

  it('shows nothing on a day with a block, or under five sessions', async () => {
    net.sessions = past(6)
    wrap(<FocusPlanSuggestion t={t} userScope="u2" dayHasAnyBlock onAccept={() => {}} now={now} />)
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByTestId('focus-suggestion')).toBeNull()
    cleanup()
    net.sessions = past(4)
    wrap(
      <FocusPlanSuggestion
        t={t}
        userScope="u3"
        dayHasAnyBlock={false}
        onAccept={() => {}}
        now={now}
      />,
    )
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByTestId('focus-suggestion')).toBeNull()
  })
})

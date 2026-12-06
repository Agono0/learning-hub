/**
 * Scheduling a task without a pointer (S3-26 tray mode).
 *
 * The tray chip and the day row are both tap targets: select a task, then place it on a day.
 * This test drives that same two-step interaction from the keyboard alone and asserts the PATCH
 * the pointer path sends, plus that Space on the day does not scroll the page under it.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({ ok: true }))
const apiGet = vi.fn(async (path: string) => {
  if (path.startsWith('/api/tasks-schedule'))
    return {
      today: '2026-12-05',
      zone: 'Africa/Cairo',
      dayStartHour: 4,
      nowMinute: 0,
      totals: {
        dueToday: 0,
        dueInRange: 0,
        sessions: 0,
        missed: 0,
        overlaps: 0,
        plannedMinutes: 0,
      },
      days: ['2026-12-05', '2026-12-06'].map((day) => ({
        day,
        trackedMs: 0,
        blocks: [],
        dueCount: 0,
        sessions: [],
        overlaps: [],
        missedCount: 0,
        plannedMinutes: 0,
        past: false,
        states: {},
      })),
      backlog: { message: '', hitHorizon: false, moves: [], leftOver: [] },
      overdue: [],
    }
  if (path.startsWith('/api/tasks')) return { tasks: [{ id: 7, title: 'Essay draft', due: null }] }
  return {}
})

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
}))
// The next-session widget runs its own query; it is not part of this interaction.
vi.mock('../../src/components/schedule/NextSessionCard', () => ({ NextSessionCard: () => null }))
vi.mock('../../src/lib/calendar-feeds', () => ({
  loadFeedCache: () => [],
  loadSubscriptions: () => [],
}))

import SchedulePage, { dayLabel } from '../../app/schedule/page'

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <SchedulePage />
    </QueryClientProvider>,
  )
}

describe('schedule: a task can be placed on a day from the keyboard', () => {
  beforeEach(() => {
    apiSend.mockClear()
  })
  afterEach(() => cleanup())

  it('Enter selects the chip, then Enter on the day sends the PATCH the tap sends', async () => {
    renderPage()
    const chip = await screen.findByRole('button', { name: 'Essay draft' })
    fireEvent.keyDown(chip, { key: 'Enter' })
    expect(chip.getAttribute('aria-pressed')).toBe('true')

    const day = screen.getByRole('button', { name: new RegExp(`^${dayLabel('2026-12-06')}`) })
    fireEvent.keyDown(day, { key: 'Enter' })

    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/tasks/7', 'PATCH', {
        due: '2026-12-06',
        dueWithTime: false,
      }),
    )
  })

  it('Space does the same and does not scroll the page', async () => {
    renderPage()
    const chip = await screen.findByRole('button', { name: 'Essay draft' })
    fireEvent.keyDown(chip, { key: ' ' })
    const day = screen.getByRole('button', { name: new RegExp(`^${dayLabel('2026-12-06')}`) })

    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    day.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    expect(apiSend).toHaveBeenCalledWith('/api/tasks/7', 'PATCH', {
      due: '2026-12-06',
      dueWithTime: false,
    })
  })

  it('the day rows are named by their date, not by the word day', async () => {
    renderPage()
    await screen.findByRole('button', { name: 'Essay draft' })
    const named = screen
      .getAllByRole('button')
      .map((el) => el.getAttribute('aria-label') ?? '')
      .filter((label) => label.includes('schedule it here'))
    expect(named).toHaveLength(2)
    expect(named[0]).toContain(dayLabel('2026-12-05'))
    expect(named[1]).toContain(dayLabel('2026-12-06'))
    for (const label of named) expect(label).not.toMatch(/^Day /)
  })
})

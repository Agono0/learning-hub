/**
 * The reminder section on the exam dates screen (spec 24.13 ARE-158, 24.53 ARE-426): it says
 * what will fire and when, saves a changed cadence with a PUT, and asks the server to deliver
 * what came due when the screen opens.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/are-board'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/are-board.ar'

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})
vi.mock('../../src/lib/use-app-translator', () => ({
  useAppTranslator: (locale?: string) =>
    createTranslator(locale ?? 'en', {
      ...CATALOGS,
      en: { ...CATALOGS.en, ...en },
      ar: { ...CATALOGS.ar, ...ar },
    }),
}))

import { ExamDatesStudio } from '../../src/components/exam-profiles/ExamDatesStudio'

const wrap = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ExamDatesStudio />
    </QueryClientProvider>,
  )

const date = {
  id: 3,
  title: 'Physics final',
  date: '2027-06-20',
  time: '09:00',
  zoneId: 'UTC',
  profileId: null,
  workspaceId: null,
  notes: '',
  weight: 1,
  archivedAt: null,
  daysLeft: 30,
  countdownZone: 'UTC',
}

const reminders = {
  settings: null,
  pending: [
    {
      id: 1,
      reminderKey: 'milestone-7',
      kind: 'milestone',
      daysBefore: 7,
      dueAt: '2027-06-13T08:00:00.000Z',
      state: 'pending',
      decision: null,
    },
    {
      id: 2,
      reminderKey: 'morning-of',
      kind: 'morning_of',
      daysBefore: 0,
      dueAt: '2027-06-20T08:00:00.000Z',
      state: 'pending',
      decision: null,
    },
  ],
  settled: [],
}

beforeEach(() => {
  cleanup()
  apiGet.mockReset()
  apiSend.mockReset()
  apiSend.mockResolvedValue({})
  apiGet.mockImplementation(async (path: string) => {
    if (path.includes('/reminders')) return reminders
    if (path.startsWith('/api/exam-dates')) return { dates: [date] }
    if (path.startsWith('/api/academic-calendars')) return { calendars: [] }
    return { profiles: [] }
  })
})

describe('exam date reminders', () => {
  it('lists what will fire and when, and delivers what came due on open', async () => {
    wrap()
    await waitFor(() =>
      expect(screen.getByTestId('exam-reminder-pending-milestone-7')).toBeTruthy(),
    )
    expect(screen.getByTestId('exam-reminder-pending-milestone-7').textContent).toContain(
      '7 days before',
    )
    expect(screen.getByTestId('exam-reminder-pending-morning-of').textContent).toContain(
      'Morning of the exam',
    )
    expect(apiSend).toHaveBeenCalledWith('/api/exam-dates/reminders/dispatch', 'POST')
  })

  it('saves the changed cadence with a PUT carrying the milestones picked', async () => {
    wrap()
    fireEvent.click(await screen.findByText('Edit reminders'))
    const form = await screen.findByTestId('exam-reminder-form')
    expect(form).toBeTruthy()
    // Default cadence is 7 and 1: add 30, drop 1.
    fireEvent.click(screen.getByLabelText('30 days before'))
    fireEvent.click(screen.getByLabelText('1 day before'))
    fireEvent.click(screen.getByText('Save reminders'))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        expect.stringContaining('/api/exam-dates/3/reminders'),
        'PUT',
        { settings: { milestones: [30, 7], morningOf: true, morningTime: '08:00' } },
      ),
    )
  })
})

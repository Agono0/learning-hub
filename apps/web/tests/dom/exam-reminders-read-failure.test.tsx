/**
 * The reminders editor must not open on defaults when the read failed.
 *
 * `DateReminders` used to render its Edit button whenever nothing was being edited, and the click
 * did `setEditing(q.data?.settings ?? DEFAULT_REMINDER_SETTINGS)`. So a failed read - or a read
 * still in flight - opened the form on the defaults, the form said these were the person's
 * reminders, and Save wrote them over whatever was stored. A wrong sentence is a nuisance; this
 * one overwrites the user's own settings.
 *
 * The defaults are still right in one case, and `exam-dates-reminders.test.tsx` holds it: a
 * successful read that comes back with `settings: null` means the date has no cadence saved yet,
 * so the form opens on the defaults on purpose. Only a read that did not arrive may not.
 *
 * The read now draws the shared failure notice with a retry, and Edit exists only once settings
 * have actually arrived. This mounts the component against a stubbed transport; no browser run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { DateReminders } from '@/components/exam-profiles/ExamDatesStudio'

const t = ((key: string) => failureWhatEn[key] ?? key) as never

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <DateReminders dateId={7} t={t} locale="en" readerZone="Africa/Cairo" />
    </QueryClientProvider>,
  )
}

const reads = () => h.apiGet.mock.calls.filter(([p]) => String(p).includes('/reminders')).length

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiSend.mockClear()
})

afterEach(() => {
  cleanup()
})

describe('the exam reminder editor', () => {
  it('does not open on defaults when the read failed, and retries that read', async () => {
    h.apiGet.mockRejectedValue(new Error('Request failed (500)'))
    mount()

    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.reminderSettings']!)
    expect(notice.textContent).not.toContain('Request failed')

    // The whole defect in one assertion: no Edit, and so no form holding defaults.
    expect(screen.queryByRole('button', { name: 'exam.reminders.edit' })).toBeNull()
    expect(screen.queryByTestId('exam-reminder-form')).toBeNull()

    expect(reads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads()).toBe(2))
  })

  it('opens the editor on what was read, not on the default settings', async () => {
    // morningOf false is the discriminator: DEFAULT_REMINDER_SETTINGS has morningOf true, which
    // would render the morning-time field.
    h.apiGet.mockResolvedValue({
      settings: { milestones: [3], morningOf: false, morningTime: '09:15' },
      pending: [],
      settled: [],
    })
    mount()

    fireEvent.click(await screen.findByRole('button', { name: 'exam.reminders.edit' }))
    const form = await screen.findByTestId('exam-reminder-form')
    expect(within(form).queryByLabelText('exam.reminders.morningTime')).toBeNull()
    // Nothing is written until the person saves.
    expect(h.apiSend).not.toHaveBeenCalled()
  })
})

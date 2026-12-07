/**
 * The reminders dialog said "No reminders on this task yet." for a read that never answered.
 *
 * `rows.length === 0` is true both for a task with no reminders and for a read that failed, so a
 * dropped connection told the reader their reminders were gone. The failure now takes the empty
 * branch's place, with the shared notice naming the reminders and a retry for that read.
 *
 * This file had no translator at all, so the guard needed one to say what did not load. The
 * hardcoded English empty sentence beside it is pre-existing and is NOT changed here: a copy
 * change inside a behaviour PR is how a review misses the behaviour.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { TaskRemindersDialog } from '../../src/components/tasks/TaskRemindersDialog'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TaskRemindersDialog taskId={1} taskTitle="Biology" open onClose={() => {}} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockRejectedValue(new Error('Request failed (500)'))
})
afterEach(cleanup)

describe('the reminders list', () => {
  it('says the reminders could not be read instead of saying there are none', async () => {
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureEn['failure.what.taskReminders'])
    expect(screen.queryByText(/No reminders on this task yet/)).toBeNull()
  })
})

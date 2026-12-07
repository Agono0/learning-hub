/**
 * The planner's tray header read `Unscheduled (0)` for a read that never answered.
 *
 * `plannerQ` (the days) had a `LocalizedLoadFailure`; `tasksQ` (the tasks that fill the tray)
 * had none, and the tray counted `(tasksQ.data?.tasks ?? [])`. A failed read therefore drew a
 * confident zero in the same panel that said, one block above, that the planner could not be
 * read — two different claims about the same server.
 *
 * The count is the statement, so the count is what the guard replaces.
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

import { TaskPlannerBoard } from '../../src/components/tasks/TaskPlannerBoard'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TaskPlannerBoard />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockRejectedValue(new Error('Request failed (500)'))
})
afterEach(cleanup)

describe('the unscheduled tray', () => {
  it('names the tasks that did not load instead of counting them as zero', async () => {
    mount()
    // Two reads failed here (the days and the tasks), so two notices: the tray's own must name
    // the tasks, not the planner.
    const failures = await screen.findAllByTestId('localized-load-failure')
    const tray = failures.find((el) =>
      (el.textContent ?? '').includes(failureEn['failure.what.unscheduledTasks']),
    )
    expect(tray).toBeTruthy()
    expect(screen.queryByText(/Unscheduled \(0\)/)).toBeNull()
  })
})

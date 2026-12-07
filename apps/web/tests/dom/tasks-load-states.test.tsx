/**
 * /tasks has three states - loading, failed, genuinely empty - and used to render two of them at
 * once: the failure callout sat above a list that had never been read, and the empty state then said
 * "Your list is empty" and invited a first task. That is a false statement with a call to action on
 * top of it, on the screen where writing is what the reader does next.
 *
 * The failure state now takes the list's place, carries a retry, and says nothing about how many
 * tasks there are. These tests hold both halves: the failure never renders the empty state, and a
 * list that really is empty still says so.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { en as t7 } from '@learning-hub/core/i18n/catalogs/lanes/t7-ambient-resurface'

const apiGet = vi.fn()
const apiSend = vi.fn(async () => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...args),
    apiSend: (...args: unknown[]) => apiSend(...args),
  }
})

import TasksPage from '../../app/tasks/page'

/** The label reads and the subtask count, in the shapes the page reads them. */
const SIDE_READS: Record<string, unknown> = {
  '/api/tasks-tags': { tags: [] },
  '/api/tasks-projects': { projects: [] },
  '/api/tasks-sections': { sections: [] },
  '/api/tasks-sections/assignments': { assignments: [] },
  '/api/tasks?parentId=any&includeDone=1': { tasks: [] },
}

const FAILING_LIST = async (path: string): Promise<unknown> => {
  if (path === '/api/tasks') throw new Error('offline')
  return SIDE_READS[path] ?? {}
}

const listReads = () => apiGet.mock.calls.filter(([path]) => path === '/api/tasks').length

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  render(
    <QueryClientProvider client={client}>
      <TasksPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  apiGet.mockReset()
  apiSend.mockClear()
})

afterEach(cleanup)

describe('a list that could not be read', () => {
  it('says so instead of saying the list is empty', async () => {
    apiGet.mockImplementation(FAILING_LIST)
    renderPage()

    await screen.findByText('Tasks could not be loaded')
    expect(screen.queryByText('Your list is empty')).toBeNull()
    expect(screen.queryByText(/Add the first task above/)).toBeNull()
  })

  it('carries a retry that re-runs the reads', async () => {
    apiGet.mockImplementation(FAILING_LIST)
    renderPage()

    const retry = await screen.findByRole('button', { name: t7['t7.room.retryNow'] })
    const before = listReads()
    fireEvent.click(retry)
    await waitFor(() => expect(listReads()).toBeGreaterThan(before))
  })
})

describe('a list that is genuinely empty', () => {
  it('still says the list is empty, and does not claim a failure', async () => {
    apiGet.mockImplementation(async (path: string) =>
      path === '/api/tasks' ? { tasks: [] } : (SIDE_READS[path] ?? {}),
    )
    renderPage()

    await screen.findByText('Your list is empty')
    expect(screen.queryByText('Tasks could not be loaded')).toBeNull()
  })
})

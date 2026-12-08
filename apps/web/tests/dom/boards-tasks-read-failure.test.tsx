/**
 * A failed tasks read on /boards stated that the person had no tasks.
 *
 * The empty state is a line above the columns, drawn when the list came back empty. A read that
 * failed leaves the list empty too, so the page said the person's work was empty - a claim about
 * their data that the read never answered. The failure is drawn in its place now, and the empty
 * state waits for a read that answered.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as boardsLane } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async (path: string) => {
      if (path.startsWith('/api/tasks-tags')) return { tags: [] }
      if (path.startsWith('/api/tasks-projects')) return { projects: [] }
      if (path.startsWith('/api/tasks')) throw new Error('Request failed (500)')
      return {}
    }),
    apiSend: vi.fn(async () => ({})),
  }
})
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/boards',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('next/link', () => ({
  default: ({ children }: { children?: React.ReactNode }) => <a>{children}</a>,
}))
vi.mock('@/components/tasks/AddTaskBar', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, AddTaskBar: () => <div data-testid="add-task-bar" /> }
})

import BoardsPage from '../../app/boards/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <BoardsPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

it('says the tasks could not be read instead of stating there are none', async () => {
  mount()
  const failure = await screen.findByTestId('localized-load-failure')
  expect(failure.textContent).toContain(failureWhat['failure.what.boardTasks'])
  expect(screen.queryByText(boardsLane['boards.empty.title'])).toBeNull()
})

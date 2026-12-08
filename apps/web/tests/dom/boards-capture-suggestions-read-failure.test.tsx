/**
 * The capture sheet's tag and project suggestions, when their reads fail.
 *
 * Both lists come from their own endpoint. A failed read left the sheet's suggestions empty, which
 * reads as "you have no tags" and "you have no projects" rather than as two reads that never
 * answered. The sheet names each read it could not do, with its own retry, and still opens.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async (path: string) => {
      if (path.startsWith('/api/tasks-tags')) throw new Error('Request failed (500)')
      if (path.startsWith('/api/tasks-projects')) throw new Error('Request failed (500)')
      if (path.startsWith('/api/tasks')) return { tasks: [] }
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

it('names the tag and project reads it could not do, and still opens the sheet', async () => {
  mount()
  fireEvent.click(await screen.findByTestId('boards-add-task'))

  const notices = await screen.findAllByTestId('localized-load-failure')
  const text = notices.map((n) => n.textContent ?? '').join(' | ')
  expect(text).toContain(failureWhat['failure.what.taskTags']!)
  expect(text).toContain(failureWhat['failure.what.taskProjects']!)
  expect(screen.getByTestId('add-task-bar')).toBeTruthy()
})

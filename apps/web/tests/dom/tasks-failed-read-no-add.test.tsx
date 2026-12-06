import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', () => ({
  apiGet: async () => {
    throw new Error('request failed')
  },
  apiSend: vi.fn(),
}))
vi.mock('next/link', () => ({
  default: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/components/tasks/AddTaskBar', () => ({
  AddTaskBar: () => <div data-testid="add-task-bar" />,
}))
import TasksPage from '../../app/tasks/page'
afterEach(cleanup)
describe('tasks when the initial read fails', () => {
  it('does not offer a new task or claim the list is empty', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <TasksPage />
      </QueryClientProvider>,
    )
    await screen.findByText('Tasks could not be loaded')
    expect(screen.queryByTestId('add-task-bar')).toBeNull()
    expect(screen.queryByText('Your list is empty')).toBeNull()
  })
})

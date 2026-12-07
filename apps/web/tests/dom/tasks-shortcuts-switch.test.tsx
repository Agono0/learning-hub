/**
 * Turning keyboard shortcuts off turns them off on /tasks (#2896).
 *
 * The page called `taskKeyAction(event, loadShortcutOverrides())` with two arguments, so the third -
 * `enabled`, which the map's own docblock defines as `shortcuts.enabled` - took its default of true.
 * The setting exists, the designer's add-block shortcut honours it, and it has a toggle in settings;
 * on the task list it changed nothing. The page now reads the setting and passes it.
 *
 * The assertion is on the call, not on an effect: what was wrong was the argument list, and a test
 * that watched the cursor would pass or fail on how much of the list this harness can stand up.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), taskKeyAction: vi.fn(() => null) }))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => h.apiGet(...args),
    apiSend: vi.fn(async () => ({})),
  }
})

vi.mock('../../src/lib/task-keys', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/task-keys')>()
  return { ...actual, taskKeyAction: (...args: unknown[]) => h.taskKeyAction(...(args as [])) }
})

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/tasks',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('next/link', () => ({
  default: ({ children }: { children?: React.ReactNode }) => <a>{children}</a>,
}))
vi.mock('@/components/tasks/AddTaskBar', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, AddTaskBar: () => <div data-testid="add-task-bar" /> }
})

import TasksPage from '../../app/tasks/page'

function read(path: string): unknown {
  if (path.startsWith('/api/tasks-tags')) return { tags: [] }
  if (path.startsWith('/api/tasks-projects')) return { projects: [] }
  if (path.startsWith('/api/tasks-sections')) return { sections: [] }
  if (path.startsWith('/api/tasks')) return { tasks: [] }
  return {}
}

async function renderAndPress(): Promise<unknown[]> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  render(
    <QueryClientProvider client={client}>
      <TasksPage />
    </QueryClientProvider>,
  )
  await screen.findByTestId('add-task-bar')
  fireEvent.keyDown(document, { key: 'j' })
  expect(h.taskKeyAction).toHaveBeenCalled()
  return h.taskKeyAction.mock.calls.at(-1) as unknown[]
}

beforeEach(() => {
  window.localStorage.clear()
  h.apiGet.mockReset()
  h.taskKeyAction.mockClear()
  h.apiGet.mockImplementation(async (path: string) => read(path))
})

afterEach(cleanup)

describe('the shortcuts switch on /tasks', () => {
  it('tells the map the shortcuts are off when the setting is off', async () => {
    window.localStorage.setItem('shortcuts.enabled', 'false')
    const args = await renderAndPress()
    expect(args[2]).toBe(false)
  })

  it('tells the map they are on when the setting is on', async () => {
    window.localStorage.setItem('shortcuts.enabled', 'true')
    const args = await renderAndPress()
    expect(args[2]).toBe(true)
  })
})

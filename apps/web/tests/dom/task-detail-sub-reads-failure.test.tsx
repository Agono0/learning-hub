/**
 * The five reads behind the task detail panel, when they fail.
 *
 * `taskQ` already drew its failure. The five reads around it did not: a failed attachments or
 * reminders read fell through to "Nothing attached yet." and "No reminders yet." - a fact about
 * the task, made from a read that never arrived - and a failed projects, tags or subtasks read
 * drew an empty control with nothing said at all.
 *
 * Each now names what it could not read and offers the retry for that read, and the two "none yet"
 * lines are held back on a failed read.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as tasksEn } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/tasks',
  useSearchParams: () => new URLSearchParams('id=7'),
}))

import { TaskDetail } from '@/components/tasks/TaskDetail'

const task = {
  id: 7,
  title: 'Ship the thing',
  status: 'todo',
  priority: 'medium',
  projectId: null,
  tagIds: [] as number[],
  deadline: null,
  due: null,
  dueWithTime: false,
  notes: '',
  estimateMs: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const failing = [
  '/api/tasks?parentId',
  '/api/tasks-reminders',
  '/api/tasks/7/attachments',
  '/api/tasks-tags',
  '/api/tasks-projects',
]

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TaskDetail taskId={7} open onClose={() => {}} onChanged={() => {}} onDeleted={() => {}} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path) === '/api/tasks/7') return { task }
    if (failing.some((prefix) => String(path).startsWith(prefix))) {
      throw new Error('Request failed (500)')
    }
    return {}
  })
})
afterEach(() => cleanup())

describe('the task detail panel', () => {
  it('names each sub-read that failed and holds back the "none yet" lines', async () => {
    mount()

    await waitFor(() => expect(screen.getAllByTestId('localized-load-failure').length).toBe(5))
    const text = screen
      .getAllByTestId('localized-load-failure')
      .map((n) => n.textContent)
      .join(' | ')
    for (const key of [
      'failure.what.taskProjects',
      'failure.what.taskTags',
      'failure.what.subtasks',
      'failure.what.taskReminders',
      'failure.what.taskAttachments',
    ]) {
      expect(text).toContain(failureWhatEn[key]!)
    }
    expect(text).not.toContain('Request failed')

    // The two lines that assert a fact about the task must not appear on a failed read.
    expect(screen.queryByText(tasksEn['taskspanels.detail-no-attachments']!)).toBeNull()
    expect(screen.queryByText(tasksEn['taskspanels.detail-no-reminders']!)).toBeNull()
  })

  it('retries the read behind the notice it belongs to', async () => {
    mount()
    await waitFor(() => expect(screen.getAllByTestId('localized-load-failure').length).toBe(5))

    const reads = (prefix: string) =>
      h.apiGet.mock.calls.filter(([p]) => String(p).startsWith(prefix)).length
    expect(reads('/api/tasks-reminders')).toBe(1)

    // The reminders notice is the fourth section; click the retry inside its own notice.
    const reminderNotice = screen
      .getAllByTestId('localized-load-failure')
      .find((n) => n.textContent?.includes(failureWhatEn['failure.what.taskReminders']!))!
    fireEvent.click(reminderNotice.querySelector('button')!)
    await waitFor(() => expect(reads('/api/tasks-reminders')).toBe(2))
  })
})

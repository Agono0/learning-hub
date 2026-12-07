/**
 * The project and tag detail pages drew a failed tasks read as an empty project or an empty tag.
 *
 * `tasksQ.data?.tasks ?? []` fed three things at once: the count in the header, the "no tasks yet"
 * line, and the number the delete question quotes. A read that never answered therefore said the
 * project had no tasks, invited the reader to add one, and told them that deleting the project
 * would move 0 tasks to the inbox.
 *
 * Both pages now give way to the shared failure notice for that read, hold back the count, and ask
 * the delete question without a number rather than with a wrong one.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

const transport = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiSend: vi.fn(async () => ({ ok: true })),
}))

vi.mock('@/lib/transport', () => transport)
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/tasks/projects/detail',
  useSearchParams: () => new URLSearchParams('id=7'),
}))

import ProjectDetailPage from '../../app/tasks/projects/detail/page'
import TagDetailPage from '../../app/tasks/tags/detail/page'

const t = createAppTranslator('en', 'latn')

const project = {
  id: 7,
  title: 'Ship the thing',
  notes: null,
  backlogFlag: false,
  color: 'indigo',
  archivedAt: null,
}

/** Everything answers except the tasks list, which is the read under test. */
function failOnlyTheTasksList(): void {
  transport.apiGet.mockImplementation((url: string) => {
    if (url.startsWith('/api/tasks?')) return Promise.reject(new Error('Request failed (500)'))
    if (url.startsWith('/api/tasks-tags')) {
      return Promise.resolve({ tags: [{ id: 7, name: 'focus', color: 'indigo' }] })
    }
    if (url.startsWith('/api/tasks-projects/')) return Promise.resolve({ project })
    return Promise.resolve({})
  })
}

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('a project whose tasks could not be read', () => {
  it('says so instead of showing an empty project', async () => {
    failOnlyTheTasksList()
    mount(<ProjectDetailPage />)

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.projectTasks'))
    // The empty state's only link goes to the task list, and it is not there to offer.
    expect(document.querySelector('a[href="/tasks"]')).toBeNull()
    expect(screen.queryByText(/No tasks in this project yet/)).toBeNull()
  })
})

describe('a tag whose tasks could not be read', () => {
  it('says so instead of showing a tag with no tasks', async () => {
    failOnlyTheTasksList()
    mount(<TagDetailPage />)

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.tagTasks'))
    // The empty line spells the tag out in a <code> element: "#focus". Nothing else on the page
    // uses one.
    expect(document.querySelector('code')).toBeNull()
  })
})

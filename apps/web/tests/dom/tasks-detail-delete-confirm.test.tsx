/**
 * IMPLEMENTATION-STATUS.md:135 (spec 16.55): a destructive control asks first.
 *
 * The project detail page deleted on a single click: it moves its tasks to the inbox, and /restore
 * only clears archivedAt, so it cannot be undone. Each case below clicks the danger button, asserts
 * nothing has been sent, then confirms and asserts the DELETE goes out once; the second case cancels
 * and asserts it never does. On a tree without the gate the first assertion in each "asks first"
 * case fails.
 *
 * The tag detail page used to be covered here too. It has its own file now,
 * tags-detail-delete-confirm.test.tsx, written against the copy that page asks with ("Delete tag" /
 * "Keep it"); the two cases that lived here still clicked the older "Delete" / "Cancel" labels and
 * went red when that copy changed, while testing nothing the other file does not.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const h = vi.hoisted(() => ({
  push: vi.fn(),
  apiSend: vi.fn((_url: string, _method?: string) => Promise.resolve({ ok: true })),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: h.push, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/tasks',
  useSearchParams: () => new URLSearchParams('id=7'),
}))

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url.startsWith('/api/tasks-projects/')) {
      return Promise.resolve({
        project: {
          id: 7,
          title: 'Deep work',
          notes: null,
          backlogFlag: false,
          color: null,
          archivedAt: null,
        },
      })
    }
    if (url.startsWith('/api/tasks')) return Promise.resolve({ tasks: [] })
    return Promise.resolve({})
  },
  apiSend: h.apiSend,
  HubApiError: class extends Error {},
}))

import ProjectDetailPage from '../../app/tasks/projects/detail/page'

function renderPage(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

/** Lets a mutation queued by the click run, so a tree without the gate fails on the request. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50))
const PROJECT_DELETE = 'Delete project (tasks move to the inbox)'

beforeEach(() => {
  h.push.mockClear()
  h.apiSend.mockReset()
  h.apiSend.mockImplementation((_url: string, _method?: string) => Promise.resolve({ ok: true }))
})
afterEach(cleanup)

describe('/tasks/projects/detail', () => {
  it('asks before it deletes the project, and deletes once on confirm', async () => {
    renderPage(<ProjectDetailPage />)
    fireEvent.click(await screen.findByRole('button', { name: PROJECT_DELETE }))
    await settle()
    expect(h.apiSend).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(h.apiSend).toHaveBeenCalledTimes(1))
    expect(h.apiSend.mock.calls[0][0]).toBe('/api/tasks-projects/7')
    expect(h.apiSend.mock.calls[0][1]).toBe('DELETE')
  })

  it('leaves the project alone when the question is cancelled', async () => {
    renderPage(<ProjectDetailPage />)
    fireEvent.click(await screen.findByRole('button', { name: PROJECT_DELETE }))
    await settle()
    expect(h.apiSend).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(h.apiSend).not.toHaveBeenCalled()
  })
})

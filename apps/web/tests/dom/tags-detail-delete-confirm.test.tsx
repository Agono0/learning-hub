/**
 * /tasks/tags/detail: the Delete button called deleteM.mutate() straight from onClick, so one
 * click unlinked every task carrying the tag, with no confirm and no undo. It now asks first,
 * through the same gate the tags list uses.
 *
 * These fail on revert: the DELETE must not fire until the question is answered, and it must fire
 * once when the answer is yes.
 */
import React, { Suspense } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { send } = vi.hoisted(() => ({ send: vi.fn(() => Promise.resolve({ ok: true })) }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('id=7'),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/',
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url.startsWith('/api/tasks-tags')) {
      return Promise.resolve({ tags: [{ id: 7, name: 'focus', color: 'indigo' }] })
    }
    return Promise.resolve({ tasks: [] })
  }),
  apiSend: send,
}))

import TagDetailPage from '../../app/tasks/tags/detail/page'

const QUESTION = 'Delete the tag "focus"?'

beforeEach(() => {
  window.localStorage.clear()
  send.mockClear()
})
afterEach(cleanup)

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Suspense fallback={null}>
        <TagDetailPage />
      </Suspense>
    </QueryClientProvider>,
  )
}

describe('/tasks/tags/detail deleting a tag', () => {
  it('asks before deleting and sends nothing on the first click', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(
      await screen.findByRole('button', { name: 'Delete tag (tasks are unlinked, not deleted)' }),
    )

    expect(await screen.findByText(QUESTION)).toBeTruthy()
    expect(send).not.toHaveBeenCalled()
  })

  it('keeps the tag when the person backs out', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(
      await screen.findByRole('button', { name: 'Delete tag (tasks are unlinked, not deleted)' }),
    )
    await screen.findByText(QUESTION)

    await user.click(screen.getByRole('button', { name: 'Keep it' }))

    await waitFor(() => expect(screen.queryByText(QUESTION)).toBeNull())
    expect(send).not.toHaveBeenCalled()
  })

  it('deletes exactly once after the person confirms', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(
      await screen.findByRole('button', { name: 'Delete tag (tasks are unlinked, not deleted)' }),
    )
    await screen.findByText(QUESTION)

    await user.click(screen.getByRole('button', { name: 'Delete tag' }))

    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send).toHaveBeenCalledWith('/api/tasks-tags/7', 'DELETE')
  })
})

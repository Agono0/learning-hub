/**
 * /tasks/tags: the row's trash button deleted the tag, and every task-to-tag link with it, on the
 * first click, with no confirm and no undo. It now asks first, through the same gate the tag detail
 * page uses.
 *
 * These fail on revert: the DELETE must not fire until the question is answered, and it must fire
 * once when the answer is yes.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { send } = vi.hoisted(() => ({ send: vi.fn(() => Promise.resolve({ ok: true })) }))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url.startsWith('/api/tasks-tags')) {
      return Promise.resolve({ tags: [{ id: 7, name: 'focus', color: 'indigo' }] })
    }
    return Promise.resolve({ tasks: [] })
  }),
  apiSend: send,
}))

import TagsPage from '../../app/tasks/tags/page'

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
      <TagsPage />
    </QueryClientProvider>,
  )
}

describe('/tasks/tags deleting a tag', () => {
  it('asks before deleting and sends nothing on the first click', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Delete tag focus' }))

    expect(await screen.findByText(QUESTION)).toBeTruthy()
    expect(send).not.toHaveBeenCalled()
  })

  it('keeps the tag when the person backs out', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Delete tag focus' }))
    await screen.findByText(QUESTION)

    await user.click(screen.getByRole('button', { name: 'Keep it' }))

    await waitFor(() => expect(screen.queryByText(QUESTION)).toBeNull())
    expect(send).not.toHaveBeenCalled()
  })

  it('deletes exactly once after the person confirms', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Delete tag focus' }))
    await screen.findByText(QUESTION)

    await user.click(screen.getByRole('button', { name: 'Delete tag' }))

    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send).toHaveBeenCalledWith('/api/tasks-tags/7', 'DELETE')
  })
})

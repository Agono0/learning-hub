/**
 * /tasks/tags: a failed load must not read as an empty list, and the retry it offers must exist.
 *
 * The page used to render two contradictory things at once when /api/tasks-tags failed: an alert
 * saying the tags could not be loaded, and the "No tags yet" empty state inviting the person to
 * create their first tag. It also told them to try again with nothing to press.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
  apiSend: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
}))

import TagsPage from '../../app/tasks/tags/page'

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TagsPage />
    </QueryClientProvider>,
  )
}

describe('/tasks/tags when the tags request fails', () => {
  it('says the tags could not be loaded', async () => {
    renderPage()
    expect(await screen.findByText('Tags could not be loaded — try again.')).toBeTruthy()
  })

  it('does not claim the person has no tags', async () => {
    renderPage()
    await screen.findByText('Tags could not be loaded — try again.')
    expect(screen.queryByText('No tags yet')).toBeNull()
  })

  it('offers the retry its copy promises', async () => {
    renderPage()
    await screen.findByText('Tags could not be loaded — try again.')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })

  it('never prints the error message itself', async () => {
    renderPage()
    await screen.findByText('Tags could not be loaded — try again.')
    await waitFor(() => expect(document.body.textContent ?? '').not.toContain('boom'))
  })
})

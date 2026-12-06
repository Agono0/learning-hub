/**
 * /courses on a non-JSON 5xx (the RV-8 pattern): the transport builds `error.message` from the
 * response body, so the failure branch used to print a fragment of the server's HTML error page
 * as page text, under a title that said the courses could not be loaded.
 *
 * Every other catalog surface renders `LoadFailure`, which classifies the failure and never
 * renders the error's own words. This holds /courses to the same rule: the fragment must not
 * reach the document, the page must say what failed, and the retry it offers must refetch.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const RAW = '<!DOCTYPE html><html><head><title>502 Bad Gateway</title></head><body>nginx'
const fail = () => Promise.reject(new Error(RAW))
const apiGet = vi.fn(() => fail())

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: () => apiGet(),
    apiSend: () => fail(),
    apiStream: () => fail(),
  }
})

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
    MotionItem: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  }
})
;(globalThis as unknown as { React: typeof React }).React = React

import CoursesPage from '../../app/courses/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CoursesPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  apiGet.mockClear()
})

afterEach(cleanup)

describe('/courses when the catalog read fails', () => {
  it('never puts the transport message on the page, and says what failed instead', async () => {
    mount()

    await waitFor(() => expect(screen.getByText(/Couldn't load your courses/i)).toBeTruthy())

    const text = document.body.textContent ?? ''
    expect(text).not.toContain('nginx')
    expect(text).not.toContain('502 Bad Gateway')
    expect(text).not.toContain('<!DOCTYPE')
  })

  it('offers a retry that refetches the catalog', async () => {
    mount()

    const retry = await screen.findByRole('button', { name: /try again/i })
    const before = apiGet.mock.calls.length
    fireEvent.click(retry)
    await waitFor(() => expect(apiGet.mock.calls.length).toBeGreaterThan(before))
  })
})

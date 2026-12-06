/**
 * A failed load on a task detail page is a failure, not a missing record.
 *
 * Both pages folded the query's error into their not-found test, so a request that never landed
 * rendered "that tag no longer exists" / "that project no longer exists" with a link back to the
 * list. They now separate the two: an error with no data renders LocalizedLoadFailure with a retry,
 * and the missing copy is reserved for a request that answered and had nothing.
 */
import React, { Suspense } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('id=7'),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/',
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
  apiSend: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
}))

import TagDetailPage from '../../app/tasks/tags/detail/page'
import ProjectDetailPage from '../../app/tasks/projects/detail/page'

const en = createTranslator('en').t

afterEach(cleanup)

function renderPage(node: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Suspense fallback={null}>{node}</Suspense>
    </QueryClientProvider>,
  )
}

describe('/tasks/tags/detail when the load fails', () => {
  it('reports the failure instead of saying the tag is gone', async () => {
    renderPage(<TagDetailPage />)
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(
      screen.queryByText(new RegExp(en('s4l.tasks-detail.tagMissing').slice(0, 20))),
    ).toBeNull()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })
})

describe('/tasks/projects/detail when the load fails', () => {
  it('reports the failure instead of saying the project is gone', async () => {
    renderPage(<ProjectDetailPage />)
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(
      screen.queryByText(new RegExp(en('s4l.tasks-detail.projectMissing').slice(0, 20))),
    ).toBeNull()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })
})

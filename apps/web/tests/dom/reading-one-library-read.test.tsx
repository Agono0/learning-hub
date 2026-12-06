/**
 * `/reading` asks the server for the library once per shape, not once per panel (#2373).
 *
 * Three surfaces on that page are built from the same list: the shelf, the progress panel's counts
 * and export, and the privacy panel's retention preview. Before this test they each issued their own
 * `GET /api/reading` as the page opened - three reads of one thing. The page now owns the read the
 * two panels need and hands the rows down, so there is exactly one bare `/api/reading` call, and the
 * shelf keeps its own scoped, paged call (the one with the query string).
 *
 * The instrument is the transport seam the rest of the DOM tests use: the sweep's stub answers every
 * reading route, and this test wraps `apiGet` to record what the page actually asked for. Counting at
 * that seam is the point - a component that fetches for itself shows up here, which is exactly the
 * defect, and a screenshot cannot see it.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

const calls = vi.hoisted(() => ({ paths: [] as string[] }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/reading',
  useSearchParams: () => new URLSearchParams(''),
}))
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

vi.mock('@/lib/transport', async () => {
  const real = await import('../../render-preview/sweep/stub-transport-full')
  return {
    ...real,
    apiGet: (path: string, ...rest: unknown[]) => {
      calls.paths.push(path)
      return (real.apiGet as (p: string, ...r: unknown[]) => unknown)(path, ...rest)
    },
  }
})

import ReadingPage from '../../app/reading/page'

function mount() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <ReadingPage />
    </QueryClientProvider>,
  )
}

const libraryReads = (predicate: (path: string) => boolean) => calls.paths.filter(predicate)

describe('/reading reads the library once for its panels', () => {
  afterEach(() => {
    cleanup()
    calls.paths.length = 0
  })

  it('hands one library read to the progress and privacy panels', async () => {
    const view = mount()
    await waitFor(() => expect(libraryReads((p) => p === '/api/reading').length).toBeGreaterThan(0))
    // Both panels are on the page, so the assertion below is about them and not about a surface that
    // never rendered.
    await waitFor(() =>
      expect(view.container.querySelector('[data-reading-privacy]')).not.toBeNull(),
    )

    const bare = libraryReads((p) => p === '/api/reading')
    const scoped = libraryReads((p) => p.startsWith('/api/reading?'))
    // One bare read for both panels. It was two - one in each panel - before the page handed the
    // rows down, and the failure message names the count so a second panel read is unmistakable.
    expect(bare.length).toBe(1)
    // The shelf keeps its own scoped, paged read: it is a filtered page of the library, not the
    // library, and folding it in here would change what the shelf can ask the server for.
    expect(scoped.length).toBe(1)
    // Two list reads on a page open, down from three: the shelf's page and the one the panels share.
    // (`/api/reading/trash`, `/api/reading/{id}` and the SQ3R session are different resources and are
    // not counted here.)
    expect(bare.length + scoped.length).toBe(2)
  })
})

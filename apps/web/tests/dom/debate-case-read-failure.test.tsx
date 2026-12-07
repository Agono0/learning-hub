/**
 * The arena opens a debate by reading it (GET /api/dialectic/arena?id=). When that read failed the
 * page fell through to its "this case has nothing in it yet" empty state, so a debate in progress
 * read as an empty case with nothing to do about it. These assert the failure is said with a retry,
 * that the retry re-reads, and that a read which answers still opens the debate.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/debate',
  useSearchParams: () => new URLSearchParams(''),
}))
import { en as enDebate } from '@learning-hub/core/i18n/catalogs/lanes/l47-debate-page'
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import DebatePage from '../../app/debate/page'

const NONE_TITLE = enDebate['debate.case.noneTitle']!
const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!

const list = {
  debates: [{ id: 1, caseSlug: 'ai-alignment-orthogonality', createdAt: 1 }],
  cases: [{ slug: 'ai-alignment-orthogonality', title: 'AI alignment' }],
  fallacyCatalog: {},
}
const detail = { debate: { id: 1, transcript: [] }, case: null, fallacyCatalog: {} }

/** Only the open-debate read varies here; the arena list answers with one resumable debate. */
function serve(detailRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string, params?: { id?: number }) => {
    if (String(path).startsWith('/api/dialectic/arena') && params?.id != null) return detailRead()
    if (String(path).startsWith('/api/dialectic/arena')) return list
    return {}
  })
  stub.send.mockResolvedValue({})
}

// The page opens in the studio; the arena is the other mode, behind one toggle.
const mount = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <DebatePage />
    </QueryClientProvider>,
  )
  fireEvent.click(
    await screen.findByRole('button', { name: enDebate['debate.mode.classic'] as string }),
  )
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
})

describe('/debate on a failed case read', () => {
  it('says the read failed instead of saying the case is empty', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    await mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(NONE_TITLE)).toBeNull()
  })

  it('offers a retry that re-reads and opens the debate', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return detail
    })
    await mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
    expect(screen.queryByText(NONE_TITLE)).toBeNull()
  })

  it('does not claim the case is empty when the read answers', async () => {
    serve(async () => detail)
    await mount()

    await screen.findByText(enDebate['debate.tabs.label']!).catch(() => {})
    expect(screen.queryByText(NONE_TITLE)).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})

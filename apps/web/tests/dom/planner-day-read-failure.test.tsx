/**
 * The planner's "Today" section is drawn from GET /api/planner/blocks. When that read failed the
 * section said "Nothing planned for today.", which is a statement about the person's day rather
 * than about the read, so the page told someone with a full plan that their day was clear. These
 * assert the failure is said with a retry, that the retry re-reads, and that a read which answers
 * still lists the blocks.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
// The export card reads its own preview over the network and throws outside a real server; it is
// not the surface under test here.
vi.mock('@/components/planner/PlanExportCard', () => ({ PlanExportCard: () => null }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/planner',
  useSearchParams: () => new URLSearchParams(''),
}))
import { en as enDay } from '@learning-hub/core/i18n/catalogs/lanes/l11b-planner-day'
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import PlannerPage from '../../app/planner/page'

const NOTHING_PLANNED = enDay['planner.day.blocksEmpty']!
const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!
const LABEL = 'Algebra practice'

const blocks = {
  blocks: [
    { id: 1, date: '2026-12-07', startMinute: 540, endMinute: 600, minutes: 60, label: LABEL },
  ],
}

/** Only the day's blocks vary here; the page's other reads answer with quiet shapes. */
function serve(blocksRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/planner/blocks')) return blocksRead()
    return {}
  })
  stub.send.mockResolvedValue({})
}

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PlannerPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
})

describe('/planner today on a failed block read', () => {
  it('says the read failed instead of saying nothing is planned', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(NOTHING_PLANNED)).toBeNull()
  })

  it('offers a retry that re-reads and lists the blocks', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return blocks
    })
    mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    expect(await screen.findByText(new RegExp(LABEL))).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.queryByText(NOTHING_PLANNED)).toBeNull()
  })

  it('lists the blocks when the read answers', async () => {
    serve(async () => blocks)
    mount()

    expect(await screen.findByText(new RegExp(LABEL))).toBeTruthy()
    expect(screen.queryByText(NOTHING_PLANNED)).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})

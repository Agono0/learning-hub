/**
 * Four sections used to disappear, with no message, when their own read failed: the capture
 * folders line on /inbox/organize, the at-rest encryption panel on /settings/storage, the drill
 * entry on /exam-sim and the copied-plans panel under a shared plan. Each now says the read failed
 * and offers a retry; a read that succeeded is unchanged.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/',
}))

const FAILING = [
  '/api/capture/organize/folders',
  '/api/settings/at-rest',
  '/api/exam-attempts/drill',
  '/api/share/plan/copy',
]
const failing = { on: true }
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url?: string) => {
    const u = url ?? ''
    if (failing.on && FAILING.some((f) => u.startsWith(f))) {
      return Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
    }
    if (u.startsWith('/api/capture/organize/items')) return Promise.resolve({ items: [] })
    if (u.startsWith('/api/capture/organize/merges')) return Promise.resolve({ merges: [] })
    if (u.startsWith('/api/capture/organize/tags')) return Promise.resolve({ tags: [] })
    if (u.startsWith('/api/capture/organize/stale')) return Promise.resolve({ days: 30, items: [] })
    if (u.startsWith('/api/capture/organize/archive')) return Promise.resolve({ archived: [] })
    return Promise.resolve({})
  }),
  apiSend: vi.fn(() => Promise.resolve({})),
}))

import { ExamDrillEntry } from '@/components/exam-profiles/ExamDrillEntry'
import { CopiedPlansPanel } from '@/components/share/CopiedPlansPanel'
import OrganizePage from '../../app/inbox/organize/page'
import StoragePage from '../../app/settings/storage/page'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

afterEach(() => {
  cleanup()
  failing.on = true
})

describe('a failed read is not an absent section', () => {
  it.each([
    ['ExamDrillEntry', <ExamDrillEntry key="d" />],
    ['CopiedPlansPanel', <CopiedPlansPanel key="c" />],
    ['/inbox/organize folders', <OrganizePage key="o" />],
    ['/settings/storage at-rest', <StoragePage key="s" />],
  ])('%s shows the failure and never the server text', async (_name, ui) => {
    mount(ui)
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('shows no failure for the drill entry and the copied plans when their reads succeed', async () => {
    failing.on = false
    mount(
      <>
        <ExamDrillEntry />
        <CopiedPlansPanel />
      </>,
    )
    await new Promise((r) => setTimeout(r, 60))
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})

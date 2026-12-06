/**
 * The graph's own words come from the catalog, and a failed load can be retried (page audit of
 * `/notes/graph`, findings A1 and A2).
 *
 * Four strings on this page were English literals while the controls around them were translated:
 * the orphan toggle, the count line, the failure sentence and the empty state. And the failure was a
 * dead sentence with nothing to press. What this holds: the failure names itself in the reader's
 * language and offers a retry that runs the read again, the empty state does the same, the count
 * line is the catalog's, and the orphan toggle is translated.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n'
import { en as graphEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'
import { ar as graphAr } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph.ar'

let locale = 'en'

const pagesRequest = vi.fn()
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...args),
}))
vi.mock('@/lib/notes-actions', () => ({
  resolveWorkspaceId: async () => 'w-1',
}))
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (key: string) => (key === 'language.locale' ? locale : undefined),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: (stored?: string) =>
    createTranslator(stored ?? 'en', {
      ...CATALOGS,
      en: { ...CATALOGS.en, ...graphEn },
      ar: { ...CATALOGS.ar, ...graphAr },
    }),
}))
// The panel beside the graph reads pages through the transport; keep it off the network.
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ pages: [] })),
  apiSend: vi.fn(async () => ({})),
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}))

import { NoteGraphView } from '@/components/pages/NoteGraphView'

/** The catalog, not a typed copy of it, so a changed sentence does not need a changed test. */
const t = createTranslator('en', { ...CATALOGS, en: { ...CATALOGS.en, ...graphEn } })
const tAr = createTranslator('ar', { ...CATALOGS, ar: { ...CATALOGS.ar, ...graphAr } })

const node = (id: string, degree: number) => ({ id, title: id, degree })

/** The page's neighbours read through the query client too, so the view needs one. */
const wrap = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <NoteGraphView />
    </QueryClientProvider>,
  )

beforeEach(() => {
  cleanup()
  locale = 'en'
  pagesRequest.mockReset()
})

describe('the graph when its read fails', () => {
  it('names the failure in the catalog’s words and retries the read', async () => {
    pagesRequest.mockRejectedValue(new Error('offline'))
    wrap()
    const retry = await screen.findByTestId('graph-retry')
    expect(screen.getByText(t.t('graph.failed'))).toBeTruthy()
    const before = pagesRequest.mock.calls.length
    pagesRequest.mockResolvedValue({ nodes: [], edges: [] })
    fireEvent.click(retry)
    await waitFor(() => expect(pagesRequest.mock.calls.length).toBeGreaterThan(before))
    // The retry cleared the failure and the empty state took its place.
    await waitFor(() => expect(screen.queryByTestId('graph-retry')).toBeNull())
    expect(screen.getByText(t.t('graph.empty'))).toBeTruthy()
  })

  it('speaks Arabic for the failure, the retry and the orphan toggle', async () => {
    locale = 'ar'
    pagesRequest.mockRejectedValue(new Error('offline'))
    wrap()
    await screen.findByTestId('graph-retry')
    expect(screen.getByText(tAr.t('graph.failed'))).toBeTruthy()
    expect(screen.getByText(tAr.t('graph.retry'))).toBeTruthy()
    expect(screen.getByText(tAr.t('graph.orphans'))).toBeTruthy()
  })

  it('states the shown and total pages in the reader’s language', async () => {
    locale = 'ar'
    pagesRequest.mockResolvedValue({
      nodes: [node('p-1', 2), node('p-2', 1)],
      edges: [{ from: 'p-1', to: 'p-2' }],
    })
    wrap()
    await waitFor(() =>
      expect(
        screen.getByText(tAr.t('graph.count', { shown: 2, total: 2, links: 1 })),
      ).toBeTruthy(),
    )
  })
})

/**
 * The library search screen's states (SRCH-1).
 *
 * The route test proves the payload; this proves the page turns each state into words a person can act on:
 * nothing matched offers the two ways out, a timeout names what did not finish, a missing index says which
 * kind was skipped, and a cut group says how many were left out.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const net = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('@/lib/transport', () => ({ apiGet: net.apiGet, apiSend: net.apiSend }))
// The lane's keys reach the merged catalog when the orchestra registers them, so the translator reads the
// lane files directly: the test asserts the words a person reads, not a dotted key.
vi.mock('@/lib/use-app-translator', async () => {
  const merged = await import('@learning-hub/core/i18n/catalogs/en')
  const capture = await import('@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture')
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/s6b-search-library')
  const table: Record<string, string> = {
    ...(merged.en as Record<string, string>),
    ...capture.en,
    ...lane.en,
  }
  const fill = (template: string, vars?: Record<string, unknown>) =>
    template.replace(/\{(\w+)\}/g, (_, key) => String(vars?.[key] ?? ''))
  return {
    useAppTranslator: () => ({
      t: (key: string, vars?: Record<string, unknown>) => fill(table[key] ?? key, vars),
      dir: 'ltr',
    }),
  }
})

const { LibrarySearch } = await import('../../src/components/search/LibrarySearch')

const base = {
  state: 'results',
  stateKey: 'l6.search.state.results',
  indexState: 'ready',
  groups: [],
  shown: 0,
  matched: 0,
  truncated: false,
  pendingKinds: [],
  skippedKinds: [],
  inkUnrecognized: 0,
  inkCountLineKey: null,
  actions: [],
  line: [],
  chips: [],
  errors: [],
  unapplied: [],
}

function answer(library: Record<string, unknown>) {
  net.apiGet.mockImplementation(async (path: string) =>
    path === '/api/search/ink' ? { owners: [] } : { ...base, ...library },
  )
}

function mount(onQuery = vi.fn(), query = 'loci') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <LibrarySearch query={query} onQuery={onQuery} />
    </QueryClientProvider>,
  )
  return onQuery
}

describe('LibrarySearch', () => {
  beforeEach(() => {
    cleanup()
    net.apiGet.mockReset()
    net.apiSend.mockReset()
  })

  it('offers both ways out when nothing matched, and the first rewrites the query', async () => {
    answer({
      state: 'no-match',
      actions: ['l6.search.action.titlesOnly', 'l6.search.action.insideDocument'],
    })
    const onQuery = mount()
    const titles = await screen.findByRole('button', { name: /titles/i })
    fireEvent.click(titles)
    expect(onQuery).toHaveBeenCalledWith('title:"loci"')
    expect(screen.getByRole('button', { name: /inside|document/i })).toBeTruthy()
  })

  it('names what did not finish on a timeout', async () => {
    answer({ state: 'timeout', pendingKinds: ['ink'] })
    mount()
    await waitFor(() =>
      expect(document.querySelector('[data-state="timeout"]')?.textContent).toMatch(/too long/i),
    )
  })

  it('slow: keeps the results that arrived and says which kind did not finish', async () => {
    answer({
      state: 'timeout',
      pendingKinds: ['ink'],
      matched: 1,
      shown: 1,
      groups: [
        {
          kind: 'document',
          labelKey: 'l6.search.kind.document',
          hits: [
            {
              id: 'd1',
              title: 'Method of loci notes',
              href: '/library/d1',
              snippet: '',
              fields: [],
            },
          ],
          matched: 1,
          truncated: false,
        },
      ],
    })
    mount()
    await waitFor(() =>
      expect(document.querySelector('[data-state="timeout"]')?.textContent).toMatch(
        /These results arrived; not finished: .+/,
      ),
    )
    expect(document.querySelector('[data-state="timeout"]')?.textContent).not.toMatch(
      /nothing|no match/i,
    )
  })

  it('slow: a kind still running at the end reads "could not read", never an empty list', async () => {
    answer({ state: 'partial', pendingKinds: ['attachment'] })
    mount()
    await waitFor(() =>
      expect(document.querySelector('[data-state="partial"]')?.textContent).toMatch(
        /Could not read: Attached file\. The rest is shown\./,
      ),
    )
  })

  it('index not built: says the index is rebuilding when it is building rather than missing', async () => {
    answer({ state: 'building', indexState: 'building' })
    mount()
    await waitFor(() => expect(document.querySelector('[data-state="building"]')).not.toBeNull())
    const text = document.querySelector('[data-state="building"]')?.textContent ?? ''
    expect(text).toMatch(/still being rebuilt.*Everything else was\./s)
    expect(text).not.toMatch(/has not been built/)
  })

  it('says the index is missing and which kind was skipped', async () => {
    answer({ state: 'building', indexState: 'missing', skippedKinds: ['attachment'] })
    mount()
    await waitFor(() =>
      expect(document.querySelector('[data-state="building"]')?.textContent).toMatch(
        /has not been built.*Not searched: Attached file/s,
      ),
    )
  })

  it('says how many were cut when a group is truncated', async () => {
    answer({
      groups: [
        {
          kind: 'document',
          labelKey: 'l6.search.kind.document',
          hits: [],
          matched: 120,
          truncated: true,
        },
      ],
    })
    mount()
    const note = await screen.findByRole('note')
    expect(note.textContent).toMatch(/0 of 120/)
  })

  it('does not ask the server while the query is empty', async () => {
    answer({})
    mount(vi.fn(), '')
    await waitFor(() => expect(net.apiGet).toHaveBeenCalledWith('/api/search/ink'))
    expect(net.apiGet.mock.calls.some(([p]) => p === '/api/search/library')).toBe(false)
  })
})

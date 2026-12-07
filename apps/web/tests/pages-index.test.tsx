/**
 * The pages index (#2349): `/pages` answered 404 because no route existed at the root of the five
 * pages sub-routes. This renders the route's view with a workspace open and asserts what a person
 * sees there - the list it asks for, the rows it links, and the three states a list can be in
 * (loading is not asserted; empty and no-match are, because those are the two that read as a bug
 * when they are wrong).
 *
 * The transport is a stub: this proves what the view asks and shows, not that the list route
 * answers. `pages` route tests cover the handler.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { en } from '../../../packages/core/src/i18n/catalogs/lanes/a3-pages-workspace'
import { PageIndex } from '@/components/pages/PageIndex'

const page = (id: string, title: string, updatedAt: number) => ({
  id,
  workspaceId: 'ws-1',
  parentId: null,
  kind: 'page' as const,
  title,
  icon: null,
  cover: null,
  properties: {},
  position: 'a0',
  locked: false,
  width: null,
  createdAt: updatedAt,
  updatedAt,
  deletedAt: null,
})

function mount() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PageIndex />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.setItem('pages-active-workspace', 'ws-1')
  stub.get.mockReset()
  stub.send.mockReset()
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  stub.get.mockReset()
})

describe('the pages index', () => {
  it('asks the list route for this workspace and links each page to its workspace', async () => {
    stub.get.mockResolvedValue({
      pages: [page('p-bio', 'Biology notes', 2), page('p-old', 'Old syllabus', 1)],
    })
    mount()
    expect(await screen.findByText(en['pagesWs.index.title'])).toBeTruthy()
    // The list is newest first, and the row opens the page workspace at that page.
    const rows = await screen.findAllByRole('link')
    expect(rows.map((row) => row.textContent)).toEqual(['Biology notes', 'Old syllabus'])
    expect(rows[0]?.getAttribute('href')).toBe('/p?pageId=p-bio')
    expect(stub.get).toHaveBeenCalledWith('/api/pages', { workspaceId: 'ws-1', q: undefined })
  })

  it('says the list is empty rather than rendering an empty panel', async () => {
    stub.get.mockResolvedValue({ pages: [] })
    mount()
    expect(await screen.findByText(en['pagesWs.index.empty'])).toBeTruthy()
    expect(screen.getByText(en['pagesWs.index.emptyBody'])).toBeTruthy()
  })

  it('sends the search to the route and tells an empty answer apart from an empty workspace', async () => {
    stub.get.mockResolvedValueOnce({ pages: [page('p-bio', 'Biology notes', 2)] })
    mount()
    await screen.findByText('Biology notes')
    stub.get.mockResolvedValue({ pages: [] })
    fireEvent.change(screen.getByLabelText(en['pagesWs.index.search']), {
      target: { value: 'chemistry' },
    })
    await waitFor(() =>
      expect(stub.get).toHaveBeenCalledWith('/api/pages', { workspaceId: 'ws-1', q: 'chemistry' }),
    )
    // An empty answer to a search is "nothing matches", not "you have no pages".
    expect(await screen.findByText(en['pagesWs.index.noMatch'])).toBeTruthy()
    expect(screen.queryByText(en['pagesWs.index.empty'])).toBeNull()
  })

  it('renders an untitled page with the catalog word instead of a blank row', async () => {
    stub.get.mockResolvedValue({ pages: [page('p-blank', '   ', 3)] })
    mount()
    expect(await screen.findByText(en['pagesWs.crumbs.untitled'])).toBeTruthy()
  })
})

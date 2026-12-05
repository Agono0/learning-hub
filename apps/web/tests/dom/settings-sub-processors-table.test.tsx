import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { subProcessorPage } from '@learning-hub/core/compliance/sub-processors'

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: transport.get, apiSend: transport.send }))

import SubProcessorsPage from '../../app/settings/sub-processors/page'

/**
 * The published sub-processor list. Three things are held here, all of them about a value the page
 * takes from the API and puts straight on screen: the four-column table scrolls inside itself
 * instead of pushing the page sideways at 390, the published day is formatted like every other date
 * rather than printed as an ISO string, and the agreement link is a same-origin path.
 */
const PUBLISHED = {
  published: true,
  entries: [
    {
      name: 'Acme Cloud',
      purpose: 'Hosting and backups for published pages',
      dataCategories: ['pages', 'attachments'],
      location: 'eu',
    },
  ],
  version: 3,
  updatedOn: '2026-11-01',
  note: 'This list is the living appendix of the data processing agreement.',
  dpaLink: '/legal/dpa#sub-processors',
  readableBy: 'any member',
  noticeDays: 30,
}

function renderPage() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <SubProcessorsPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  cleanup()
  transport.get.mockReset()
  transport.get.mockResolvedValue(PUBLISHED)
})

describe('/settings/sub-processors', () => {
  it('gives 390 a labelled block per entry and keeps the table for sm and up', async () => {
    renderPage()
    const table = await screen.findByRole('table')

    // The table is the wide layout: hidden under sm, and scrolling inside its own box when shown.
    const tableBox = table.parentElement as HTMLElement
    expect(tableBox.className).toContain('hidden')
    expect(tableBox.className).toContain('sm:block')
    expect(tableBox.className).toContain('overflow-x-auto')

    // What 390 actually gets: one block per entry, each with its own labels, so no column has to
    // crush and nothing is clipped at the right edge.
    const cards = document.querySelectorAll('ul.sm\\:hidden > li')
    expect(cards.length).toBe(PUBLISHED.entries.length)
    const first = cards[0] as HTMLElement
    expect(first.textContent).toContain(PUBLISHED.entries[0].purpose)
    expect(first.querySelectorAll('dt').length).toBe(3)
  })

  it('formats the published day instead of printing the ISO string', async () => {
    renderPage()
    await screen.findByRole('table')
    const text = (document.body.textContent ?? '').replace(/\s+/g, ' ')
    expect(text).not.toContain('2026-11-01')
    expect(text).toContain('2026')
  })

  it('names the region and renders the notice it fetches, instead of a code and an unused field', async () => {
    renderPage()
    await screen.findByRole('table')
    const text = (document.body.textContent ?? '').replace(/\s+/g, ' ')
    expect(text).not.toMatch(/\beu\b/)
    expect(text).toContain('Europe')
    expect(text).toContain('A change is announced 30 days before it takes effect.')
  })

  it('links the agreement to a same-origin path, which is what the page relies on', async () => {
    renderPage()
    const link = await screen.findByRole('link')
    expect(link.getAttribute('href')).toBe('/legal/dpa#sub-processors')

    // The page puts this value straight into href, so it has to be a path this app owns. It is a
    // constant in core, not something the published artifact can set: no scheme, no host.
    const fromCore = subProcessorPage({ version: 1, updatedOn: '2026-11-01', entries: [] }).dpaLink
    expect(fromCore.startsWith('/')).toBe(true)
    expect(fromCore).not.toContain(':')
  })
})

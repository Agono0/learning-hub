/**
 * /palace: the locus card picker, when the card list fails.
 *
 * Each locus's select offers the first page of /api/cards. A failed read left every locus showing
 * "no attached card", which reads as a palace with nothing to attach rather than a read that did
 * not land. The editor names the read now, with the retry.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/palace',
}))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import PalacePage from '../../app/palace/page'

const palace = {
  palace: { id: 1, name: 'Home', description: '', createdAt: 'x', updatedAt: 'x' },
  items: [{ lociIndex: 0, name: 'front door', vividImage: '', cardId: null }],
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PalacePage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/cards')) throw new Error('HTTP 500: {"error":"boom"}')
    if (String(path) === '/api/palace') return { palaces: [palace] }
    if (String(path).startsWith('/api/palace/')) return palace
    return {}
  })
})
afterEach(() => cleanup())

describe('the palace locus card picker when the card list failed', () => {
  it('names the card read it could not do', async () => {
    mount()
    fireEvent.click(await screen.findByText('Home'))

    await waitFor(() => {
      expect(document.body.textContent ?? '').toContain(failureWhat['failure.what.cards']!)
    })
  })
})

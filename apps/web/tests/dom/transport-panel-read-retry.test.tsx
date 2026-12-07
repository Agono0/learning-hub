/**
 * The transport panel drew a failure line with nothing to press (#2854 category B), and it drew
 * the same line for two different things: a read that never answered, and a server that answered
 * `ok: false` with its own reason. Only the first is a failed read, so only the first gets a retry.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as transportEn } from '@learning-hub/core/i18n/catalogs/lanes/transport-panel'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn(), apiDelete: vi.fn() }))

import { TransportPanel } from '@/components/TransportPanel'

const ok = {
  ok: true,
  feature: 'tutor',
  title: 'Tutor',
  kind: 'text' as const,
  envelope: { v: 1, feature: 'tutor', system: 'You are a tutor.', prompt: 'Explain.' },
  manual: null,
}

const withQuery = (node: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{node}</QueryClientProvider>
}

afterEach(() => {
  cleanup()
  get.mockReset()
})

describe('a transport read that failed', () => {
  it('offers the retry, and pressing it reads again and draws the panel', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/ai/transport')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return ok
      }
      return {}
    })
    render(withQuery(<TransportPanel feature="tutor" />))

    expect(await screen.findByText(transportEn['transport.loadFailed']!)).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: transportEn['transport.retry']! }))

    await waitFor(() => expect(screen.queryByText(transportEn['transport.loadFailed']!)).toBeNull())
    await waitFor(() => expect(reads).toBeGreaterThan(before))
  })
})

describe('a server that answered with its own reason', () => {
  it('keeps the reason and gets no retry, because the read answered', async () => {
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/ai/transport')) return { ...ok, ok: false, error: 'No key stored.' }
      return {}
    })
    render(withQuery(<TransportPanel feature="tutor" />))

    expect(await screen.findByText('No key stored.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: transportEn['transport.retry']! })).toBeNull()
  })
})

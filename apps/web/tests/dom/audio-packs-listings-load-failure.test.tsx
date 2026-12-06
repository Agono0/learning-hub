/**
 * A failed read of the published packs is not an empty list (#2425).
 *
 * The listings query already carries its failure in the query state: `apiGet` rejects, and
 * `listings.isError` is true. The screen read `listings.data?.listings ?? []` and nothing else, so a
 * failed request rendered the "no packs published yet" empty state, which tells a publisher
 * something false about their own packs and offers no way back.
 *
 * On main this fails for the right reason: the failure copy never appears and the empty state does.
 * The third case keeps the two states apart in the other direction, so the fix cannot pass by
 * printing the failure for every empty list.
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
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))
vi.mock('@/lib/pack-store', () => ({ readInstalledPacks: () => [] }))

import { AudioPacksScreen } from '../../src/components/audio-packs/AudioPacksScreen'

const LISTINGS_URL = '/api/marketplace/sound-packs'

let listings: 'fail' | 'empty'

const listingsCalls = () => stub.get.mock.calls.filter((call) => String(call[0]) === LISTINGS_URL)

beforeEach(() => {
  listings = 'fail'
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url === LISTINGS_URL) {
      return listings === 'fail'
        ? Promise.reject(new Error('500'))
        : Promise.resolve({ listings: [] })
    }
    return Promise.resolve({ rows: [] })
  })
})
afterEach(cleanup)

function mountScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <AudioPacksScreen />
    </QueryClientProvider>,
  )
}

describe('AudioPacksScreen listings failure', () => {
  it('says the read failed instead of claiming there are no packs', async () => {
    mountScreen()

    expect(await screen.findByText('audioPacks.listings.failed')).toBeTruthy()
    expect(screen.queryByText('audioPacks.listings.empty.title')).toBeNull()
  })

  it('offers a retry that issues the read again', async () => {
    mountScreen()

    const retry = await screen.findByText('audioPacks.listings.retry')
    const before = listingsCalls().length
    listings = 'empty'
    fireEvent.click(retry)

    await waitFor(() => expect(listingsCalls().length).toBe(before + 1))
    await waitFor(() => expect(screen.queryByText('audioPacks.listings.failed')).toBeNull())
    expect(screen.queryByText('audioPacks.listings.empty.title')).toBeTruthy()
  })

  it('still shows the empty state when the read succeeds with no packs', async () => {
    listings = 'empty'
    mountScreen()

    expect(await screen.findByText('audioPacks.listings.empty.title')).toBeTruthy()
    expect(screen.queryByText('audioPacks.listings.failed')).toBeNull()
  })
})

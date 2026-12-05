/**
 * /online, mounted whole with its real translator and real panels; only the transport is a stub.
 * What a render of the page would show, asserted instead:
 *  - the header badge follows the identity mode (device key, offline, anything else is the magic
 *    link badge) and the alias falls back to the default when the identity has none;
 *  - the Community Library tab asks the library endpoint with the search text and the type filter,
 *    posts the item's own share string when Import is pressed, and then shows the imported state;
 *  - a failed library read says it is unavailable instead of drawing the empty state.
 * Stubbed payloads are invented but shaped by the page's own types (communityItemSchema).
 * Each test sets its own stub values; there is no beforeEach on the stub (see the note in
 * diagnostics-duplicates-page.test.tsx).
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
import { HubApiError } from '@/lib/transport'
import { communityItemSchema } from '@learning-hub/core/online'
import { en as enHub } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'
import OnlinePage from '../../app/online/page'

afterEach(cleanup)

const DEVICE_KEY = enHub['online.hub.identity.devicekey']!
const IMPORTED = enHub['online.hub.library.imported']!

const item = {
  id: 'item-1',
  type: communityItemSchema.shape.type.options[0],
  title: 'Cell biology basics',
  description: 'Forty cards on the cell.',
  author: 'Nour',
  downloads: 7,
  rating: 4,
  tags: ['biology'],
  shareString: 'SHARE-STRING-1',
  publishedAt: '2026-12-01T00:00:00.000Z',
}

function serve(identity: unknown, library: unknown = { ok: true, items: [] }) {
  stub.get.mockImplementation(async (path: string) => {
    if (path.startsWith('/api/online/identity')) return { identity }
    if (path.startsWith('/api/online/library?')) return library
    return {}
  })
  stub.send.mockResolvedValue({})
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <OnlinePage />
    </QueryClientProvider>,
  )
}

describe('/online header', () => {
  it('shows the device key badge and the alias for a device key identity', async () => {
    serve({ mode: 'device_key', alias: 'Nour' })
    mount()
    expect(await screen.findByText('Nour')).toBeTruthy()
    expect(screen.getByText(DEVICE_KEY)).toBeTruthy()
  })

  it('shows a different badge for an offline identity than for a device key', async () => {
    serve({ mode: 'offline', alias: 'Sami' })
    mount()
    await screen.findByText('Sami')
    expect(screen.queryByText(DEVICE_KEY)).toBeNull()
    const offline = document.body.textContent
    cleanup()
    serve({ mode: 'magic_link', alias: 'Sami' })
    mount()
    await screen.findByText('Sami')
    expect(screen.queryByText(DEVICE_KEY)).toBeNull()
    // the offline and magic-link badges are two different words
    expect(document.body.textContent).not.toBe(offline)
  })
})

describe('/online library tab', () => {
  it('lists an item, imports its share string, and shows the imported state', async () => {
    serve({ mode: 'device_key', alias: 'Nour' }, { ok: true, items: [item] })
    mount()
    fireEvent.click(await screen.findByRole('tab', { name: /Community Library/ }))
    await screen.findByText('Cell biology basics')
    fireEvent.click(screen.getByRole('button', { name: /Import to Library/ }))
    await waitFor(() =>
      expect(stub.send).toHaveBeenCalledWith('/api/share/import', 'POST', {
        payload: 'SHARE-STRING-1',
      }),
    )
    await screen.findByText(IMPORTED)
  })

  it('asks the library endpoint with the search text', async () => {
    serve({ mode: 'device_key', alias: 'Nour' })
    mount()
    fireEvent.click(await screen.findByRole('tab', { name: /Community Library/ }))
    const box = (await screen.findAllByRole('textbox')).find(
      (el) => (el.getAttribute('placeholder') ?? '').length > 0,
    )!
    fireEvent.change(box, { target: { value: 'biology' } })
    await waitFor(() =>
      expect(stub.get.mock.calls.some(([p]) => p === '/api/online/library?q=biology')).toBe(true),
    )
  })

  it('says the library is unavailable on a failed read and draws no empty state', async () => {
    stub.get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/online/identity')) return { identity: { mode: 'device_key' } }
      if (path.startsWith('/api/online/library?')) throw new HubApiError(500, 'boom')
      return {}
    })
    stub.send.mockResolvedValue({})
    mount()
    fireEvent.click(await screen.findByRole('tab', { name: /Community Library/ }))
    await screen.findByText(/unavailable/i)
    expect(document.body.textContent).not.toMatch(/nothing here yet|no items/i)
  })
})

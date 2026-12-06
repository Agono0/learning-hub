import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: transport.get, apiSend: transport.send }))
vi.mock('@/lib/vault-at-rest', () => ({
  readAtRestState: async () => ({ enabled: false, job: { state: 'idle' } }),
  enableAtRest: vi.fn(),
  disableAtRest: vi.fn(),
  resumeAtRest: vi.fn(),
}))

import StorageSettingsPage from '../../app/settings/storage/page'
import { PACKS_KEY } from '../../src/lib/pack-store'

/**
 * Removing a pack returns every scene that uses it to a synthesized mixer, and the dialog lists
 * those scenes first. Both read the scene list, which the page only asks for when the dialog opens.
 * The confirmation was live the whole time the list was still loading, so a reader who clicked
 * straight through dropped the pack with `affectedScenes` empty: the scenes kept pointing at a pack
 * that was no longer there, and the warning the dialog exists to give never appeared.
 */
function renderPage() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <StorageSettingsPage />
    </QueryClientProvider>,
  )
}

async function openRemoveDialog() {
  const remove = await screen.findAllByRole('button', { name: /remove/i })
  fireEvent.click(remove[remove.length - 1])
  return screen.getByRole('alertdialog')
}

beforeEach(() => {
  cleanup()
  transport.get.mockReset()
  transport.send.mockReset()
  window.localStorage.setItem(
    PACKS_KEY,
    JSON.stringify([
      { id: 'pack-rain', name: 'Rain', version: '1', bytes: 2048, licenses: ['CC0'], author: 'Ada' },
    ]),
  )
})

describe('removing a pack before its scene list has loaded', () => {
  it('cannot be confirmed while the list is still loading', async () => {
    transport.get.mockImplementation((path: string) => {
      if (path === '/api/scenes') return new Promise(() => {})
      return Promise.resolve({})
    })

    renderPage()
    const dialog = await openRemoveDialog()
    const confirm = within(dialog).getAllByRole('button')[0] as HTMLButtonElement

    expect(confirm.disabled).toBe(true)
    fireEvent.click(confirm)
    expect(transport.send).not.toHaveBeenCalled()
  })

  it('can be confirmed once the list is in hand', async () => {
    transport.get.mockImplementation((path: string) => {
      if (path === '/api/scenes') return Promise.resolve({ scenes: [] })
      return Promise.resolve({})
    })

    renderPage()
    const dialog = await openRemoveDialog()
    const confirm = within(dialog).getAllByRole('button')[0] as HTMLButtonElement

    await waitFor(() => expect(confirm.disabled).toBe(false))
  })
})

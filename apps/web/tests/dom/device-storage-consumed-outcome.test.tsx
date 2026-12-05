/**
 * The two callers that already showed a save note now show it for a refused write (spec 25, T4).
 *
 * `writeInstalledPacks` and `saveOutputProfiles` used to return `void`, so the page that removes a
 * pack and the mixer that remembers a volume had nothing to read: the change looked saved on a
 * device that refused it. Both now return the wrapper's boolean, and these two cases render the real
 * screens with storage blocked and assert the sentence the person sees.
 *
 * What is asserted is the visible text, not the return value: a `false` that no screen reads is the
 * bug this pair is here to catch. The sentence is `storage.failure.write` from the catalog, so the
 * same assertion holds in either locale only through that key.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

vi.mock('@tanstack/react-query', () => ({
  // The storage page also reads the at-rest state, whose job is always present; an answer without
  // one is not a state the route can produce, so each query gets the shape its page reads.
  useQuery: ({ queryKey }: { queryKey: readonly unknown[] }) => ({
    data:
      queryKey[0] === 'vault-at-rest'
        ? {
            mode: 'off',
            job: { kind: null, state: 'idle', cursor: 0, total: 0 },
            hasParams: false,
            params: null,
          }
        : { scenes: [] },
    isLoading: false,
    error: null,
    refetch: () => Promise.resolve(),
  }),
  useQueryClient: () => ({ invalidateQueries: () => {} }),
  useMutation: ({
    mutationFn,
    onSuccess,
  }: {
    mutationFn: (arg: string) => Promise<unknown>
    onSuccess?: (result: unknown) => void
  }) => ({
    mutate: (arg: string) => {
      void Promise.resolve(mutationFn(arg)).then((result) => onSuccess?.(result))
    },
    mutateAsync: async (arg: string) => mutationFn(arg),
    isPending: false,
  }),
}))

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({ scenes: [] }),
  apiSend: () => Promise.resolve({ ok: true }),
}))

vi.mock('@/lib/ambient-engine', () => ({
  ambientEngine: { applyMixer: () => Promise.resolve() },
}))

import StorageSettingsPage from '../../app/settings/storage/page'
import { MixerPanel } from '../../src/components/ambient/MixerPanel'
import { clearDeviceStorageFailures } from '../../src/lib/device-storage'

const NOT_STORED =
  'Storage is full or blocked, so the change you just made applies to this visit only and will not survive a reload.'

const realLocalStorage = window.localStorage

const pack = {
  id: 'rain-soft',
  version: '1.0.0',
  bytes: 4096,
  licenses: ['CC-BY-4.0'],
  imported: true,
  files: [],
}

/** localStorage where reads work and every write is refused, as on a full device. */
function blockWrites(seed: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(seed))
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem(key: string) {
        return store.get(key) ?? null
      },
      setItem() {
        throw Object.assign(new Error('The quota has been exceeded.'), {
          name: 'QuotaExceededError',
        })
      },
      removeItem(key: string) {
        store.delete(key)
      },
      clear() {
        store.clear()
      },
      key: () => null,
      get length() {
        return store.size
      },
    },
  })
}

function pageText(): string {
  return (document.body.textContent ?? '').replace(/\s+/g, ' ')
}

beforeEach(() => {
  clearDeviceStorageFailures()
})

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('a removal the device refused to record', () => {
  it('says the removal is for this visit only, on the page where the removal happened', async () => {
    blockWrites({ 'ambient.packs.v1': JSON.stringify([pack]) })

    render(<StorageSettingsPage />)

    await waitFor(() => expect(pageText()).toContain('rain-soft'))

    // The row's own Remove opens the confirmation; the dialog's Remove is the mutation.
    fireEvent.click(screen.getAllByRole('button', { name: /remove/i })[0])
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: /remove/i }))

    await waitFor(() => expect(pageText()).toContain(NOT_STORED))
  })
})

describe('a volume the device refused to remember', () => {
  it('says the level is for this visit only, in the mixer it was set in', async () => {
    blockWrites()

    render(<MixerPanel />)

    const master = await screen.findByRole('slider', { name: /master/i })
    fireEvent.change(master, { target: { value: '0.5' } })

    await waitFor(() => expect(pageText()).toContain(NOT_STORED))
  })
})

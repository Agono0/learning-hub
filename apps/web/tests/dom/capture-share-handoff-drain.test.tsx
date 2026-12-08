/**
 * CAP-10: the share sheet drains the handoff container on load.
 *
 * Ten shares were kept while the app was closed (bodies in the IndexedDB `share_handoff` store,
 * pointers in localStorage). Opening the sheet moves them into the outbox in saved order, clears the
 * container in one step, and says how many came back and how many were refused.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string) => ({ decks: [] }) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({ ok: true }))
const enqueued: string[] = []

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

vi.mock('../../src/lib/capture-outbox-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/capture-outbox-store')>()
  return {
    ...actual,
    localOutboxStore: {
      list: async () => [],
      put: async (item: { clientId: string }) => {
        enqueued.push(item.clientId)
        return true
      },
      remove: async () => undefined,
      onChange: () => () => {},
      isHeld: () => false,
    },
    drainLocalOutbox: async () => undefined,
  }
})

const rows = new Map<string, unknown>()
let cleared = 0

function installFakeIndexedDb() {
  const factory = {
    open() {
      const request = {
        result: null as unknown,
        error: null,
        onsuccess: null as (() => void) | null,
        onerror: null,
        onupgradeneeded: null as (() => void) | null,
        onblocked: null,
      }
      const req = <T,>(work: () => T) => {
        const r = {
          result: undefined as T | undefined,
          error: null,
          onsuccess: null as (() => void) | null,
          onerror: null,
        }
        setTimeout(() => {
          r.result = work()
          r.onsuccess?.()
        }, 0)
        return r
      }
      const db = {
        onversionchange: null,
        close() {},
        objectStoreNames: { contains: () => true },
        createObjectStore: () => ({ createIndex() {} }),
        transaction() {
          const tx = {
            error: null,
            oncomplete: null as (() => void) | null,
            onerror: null,
            onabort: null,
            objectStore: () => ({
              getAll: () => {
                const r = req(() => [...rows.values()])
                setTimeout(() => tx.oncomplete?.(), 5)
                return r
              },
              getAllKeys: () => req(() => [...rows.keys()]),
              put: () => req(() => undefined),
              delete: () => req(() => undefined),
              clear: () => {
                const r = req(() => {
                  cleared += 1
                  rows.clear()
                })
                setTimeout(() => tx.oncomplete?.(), 5)
                return r
              },
            }),
          }
          return tx
        },
      }
      request.result = db
      setTimeout(() => request.onsuccess?.(), 0)
      return request
    },
  }
  ;(globalThis as { indexedDB?: unknown }).indexedDB = factory
}

import CaptureSharePage from '../../app/capture/share/page'

describe('/capture/share - the handoff container drains on load', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    enqueued.length = 0
    rows.clear()
    cleared = 0
    installFakeIndexedDb()
  })

  it('moves ten kept shares into the outbox in saved order and clears the container once', async () => {
    const entries = Array.from({ length: 10 }, (_, i) => ({
      id: `s${i}`,
      byteSize: 10,
      byReference: false,
      tempFileRef: null,
      savedAt: 1000 + (9 - i),
    }))
    for (const e of entries)
      rows.set(e.id, {
        id: e.id,
        byteSize: 10,
        byReference: false,
        payload: { text: `t ${e.id}`, url: '', title: '' },
      })
    window.localStorage.setItem('lh.share.handoff.v1', JSON.stringify({ entries, dropped: 1 }))
    window.history.replaceState({}, '', '/capture/share')
    render(<CaptureSharePage />)

    await waitFor(() => expect(enqueued).toHaveLength(10))
    expect(enqueued).toEqual(
      [...entries].sort((a, b) => a.savedAt - b.savedAt).map((e) => `handoff-${e.id}`),
    )
    await waitFor(() => expect(cleared).toBe(1))
    // clearAll writes the empty pointer list only once the clear transaction completes (the fake
    // completes it 5 ms after the request runs), so the pointer is awaited, not read at once.
    await waitFor(() =>
      expect(
        JSON.parse(window.localStorage.getItem('lh.share.handoff.v1') ?? '{}').entries,
      ).toEqual([]),
    )
    expect(await screen.findByText(/10 shares recovered/)).toBeTruthy()
    expect(screen.getByText(/1 more share was refused by the container limit/)).toBeTruthy()
  })
})

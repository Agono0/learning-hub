/**
 * The server section of the queue console and the hand-off that fills it (CAP-8). A send the server
 * saw fail (a 5xx) is put on the server queue and stops retrying locally; offline and a 4xx the retry
 * cannot fix are not. The console shows the server rows, labelled, with Retry on the existing route.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const calls: { path: string; method: string; body?: unknown }[] = []
let hudResult: 'ok' | '500' | '422' | 'offline' = 'ok'
let attachResult: 'ok' | '409' = 'ok'
let serverQueue: Record<string, unknown>[] = []

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      if (path === '/api/capture/queue') return { queue: serverQueue }
      throw new Error('unexpected GET')
    },
    apiSend: async (path: string, method: string, body?: unknown) => {
      calls.push({ path, method, body })
      if (path === '/api/hud/capture') {
        if (hudResult === '500') throw new actual.HubApiError(500, 'boom')
        if (hudResult === '422') throw new actual.HubApiError(422, 'bad')
        if (hudResult === 'offline') throw new TypeError('Failed to fetch')
      }
      if (path === '/api/capture/attachments' && attachResult === '409')
        throw new actual.HubApiError(409, 'not saved yet', undefined, 'capture_not_found')
      return { ok: true }
    },
  }
})

import { CaptureQueuePanel } from '@/components/capture/CaptureQueuePanel'
import { drainLocalOutbox } from '@/lib/capture-outbox-store'

const OUTBOX_KEY = 'lh.capture.outbox.v1'
const seed = (clientId = 'c-1') =>
  window.localStorage.setItem(
    OUTBOX_KEY,
    JSON.stringify([
      {
        clientId,
        accountId: 'local',
        path: '/api/hud/capture',
        body: { text: 'hello' },
        queuedAt: 1_700_000_000_000,
        tries: 0,
        state: 'waiting',
      },
    ]),
  )
const stored = () =>
  JSON.parse(window.localStorage.getItem(OUTBOX_KEY) ?? '[]') as Record<string, unknown>[]
const queuePosts = () => calls.filter((c) => c.path === '/api/capture/queue' && c.method === 'POST')

describe('server hand-off and the console server section', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    calls.length = 0
    hudResult = 'ok'
    attachResult = 'ok'
    serverQueue = []
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
  })

  it('hands a 5xx failure to the server queue and stops sending it from the device', async () => {
    seed()
    hudResult = '500'
    await drainLocalOutbox()
    expect(queuePosts()).toHaveLength(1)
    expect(queuePosts()[0]?.body).toEqual({
      clientId: 'c-1',
      path: '/api/hud/capture',
      bodyRef: 'device:c-1',
    })
    expect(stored()[0]).toMatchObject({ clientId: 'c-1', serverQueued: true })
    const hudBefore = calls.filter((c) => c.path === '/api/hud/capture').length
    await drainLocalOutbox()
    expect(calls.filter((c) => c.path === '/api/hud/capture')).toHaveLength(hudBefore)
  })

  it('keeps offline and a fixed-by-nothing 4xx on the device', async () => {
    seed()
    hudResult = 'offline'
    await drainLocalOutbox()
    expect(queuePosts()).toHaveLength(0)
    expect(stored()[0]).not.toHaveProperty('serverQueued')

    window.localStorage.clear()
    seed('c-2')
    hudResult = '422'
    await drainLocalOutbox()
    expect(queuePosts()).toHaveLength(0)
  })

  it('shows server rows labelled as server-held, with Retry on the retry route and Open to the inbox', async () => {
    serverQueue = [
      {
        id: 'srv-1',
        clientId: 'cap-9',
        path: '/api/hud/capture',
        attempts: 5,
        state: 'parked',
        parkedReason: 'boom',
        queuedAt: '2026-12-04T12:00:00.000Z',
      },
    ]
    render(<CaptureQueuePanel />)
    await waitFor(() => expect(screen.getAllByTestId('capture-console-server-row')).toHaveLength(1))
    const row = screen.getByTestId('capture-console-server-row')
    expect(row.textContent).toContain('Server-held')
    expect(screen.getByTestId('capture-console-server-counts').textContent).toContain('1 parked')
    expect(row.querySelector('a')?.getAttribute('href')).toBe('/inbox?target=cap-9')

    await act(async () => {
      fireEvent.click(row.querySelector('button') as HTMLElement)
    })
    await waitFor(() =>
      expect(calls).toContainEqual({
        path: '/api/capture/queue/retry',
        method: 'POST',
        body: { id: 'srv-1' },
      }),
    )
    expect(screen.getByText('Moved to the front of the server line.')).toBeTruthy()
  })

  it('on the device that holds the body, a server Retry sends it now', async () => {
    seed('cap-9')
    hudResult = '500'
    await drainLocalOutbox()
    expect(stored()[0]).toMatchObject({ serverQueued: true })
    serverQueue = [
      {
        id: 'srv-1',
        clientId: 'cap-9',
        path: '/api/hud/capture',
        attempts: 0,
        state: 'queued',
        parkedReason: null,
        queuedAt: '2026-12-04T12:00:00.000Z',
      },
    ]
    hudResult = 'ok'
    render(<CaptureQueuePanel />)
    await waitFor(() => expect(screen.getAllByTestId('capture-console-server-row')).toHaveLength(1))
    // The handed-off row is not also listed as a device row.
    expect(screen.queryAllByTestId('capture-console-row')).toHaveLength(0)
    await act(async () => {
      fireEvent.click(screen.getByTestId('capture-console-server-row').querySelector('button')!)
    })
    await waitFor(() => expect(stored()).toHaveLength(0))
  })

  it('treats a 409 from the attachments route as a wait: no try spent, sent once the capture is stored', async () => {
    window.localStorage.setItem(
      OUTBOX_KEY,
      JSON.stringify([
        {
          clientId: 'f-1',
          accountId: 'local',
          path: '/api/capture/attachments',
          body: { captureClientId: 'gone', mimeType: 'image/png', dataBase64: 'AAAA' },
          queuedAt: 1_700_000_000_000,
          tries: 0,
          state: 'waiting',
        },
      ]),
    )
    attachResult = '409'
    for (let i = 0; i < 6; i += 1) await drainLocalOutbox()
    expect(stored()[0]).toMatchObject({ clientId: 'f-1', state: 'waiting', tries: 0 })
    attachResult = 'ok'
    await drainLocalOutbox()
    expect(stored()).toHaveLength(0)
  })

  it('holds an attachment back while its capture row is still in the outbox', async () => {
    window.localStorage.setItem(
      OUTBOX_KEY,
      JSON.stringify([
        {
          clientId: 'cap',
          accountId: 'local',
          path: '/api/hud/capture',
          body: { text: 'x' },
          queuedAt: 1,
          tries: 0,
          state: 'waiting',
        },
        {
          clientId: 'cap-file',
          accountId: 'local',
          path: '/api/capture/attachments',
          body: { captureClientId: 'cap', mimeType: 'image/png', dataBase64: 'AAAA' },
          queuedAt: 2,
          tries: 0,
          state: 'waiting',
        },
      ]),
    )
    hudResult = 'offline'
    await drainLocalOutbox()
    expect(calls.filter((c) => c.path === '/api/capture/attachments')).toHaveLength(0)
    hudResult = 'ok'
    await drainLocalOutbox()
    await drainLocalOutbox()
    expect(stored()).toHaveLength(0)
  })
})

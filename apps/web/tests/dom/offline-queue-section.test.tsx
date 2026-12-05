/**
 * Settings → "Waiting to be sent": the surface over the offline write queue.
 *
 * The queue keeps a write the server never answered. A queue nobody can see is
 * indistinguishable from work that vanished, so this renders the real section, seeds one
 * waiting write, and does the three things a person can do with it: send it, watch it stay
 * when the server still does not answer, and discard it.
 *
 * The three outcomes are the whole point of the section: sent removes the row, no answer
 * keeps it and says so, and a refusal drops it rather than retrying a request the server
 * already rejected.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const mocks = vi.hoisted(() => ({
  net: { mode: 'sent' as 'sent' | 'offline' | 'refused' },
  HubApiError: class HubApiError extends Error {
    status = 0
    detail?: unknown
    code?: string
    constructor(status: number, message: string, detail?: unknown, code?: string) {
      super(message)
      this.name = 'HubApiError'
      this.status = status
      this.detail = detail
      this.code = code
    }
  },
}))

// The real transport, with only the two network calls replaced: the module's event names and
// error class are part of the behaviour under test, and stubbing them would hide it.
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  mocks.HubApiError = actual.HubApiError
  return {
    ...actual,
    apiSend: () => {
      if (mocks.net.mode === 'sent') return Promise.resolve({})
      if (mocks.net.mode === 'offline') return Promise.reject(new TypeError('Failed to fetch'))
      return Promise.reject(new mocks.HubApiError(410, 'the server refused this write'))
    },
    apiGet: () => Promise.reject(new TypeError('Failed to fetch')),
  }
})

;(globalThis as unknown as { React: typeof React }).React = React

import { OfflineQueueSection } from '../../app/settings/sections/OfflineQueueSection'

const QUEUE_KEY = 'lh.offline-queue.v1'

function seedOneWrite(label = 'focus session') {
  const entry = {
    id: 'q-1',
    path: '/api/focus/7',
    method: 'PATCH',
    body: { actualMinutes: 25, completed: true },
    label,
    createdAt: Date.now(),
    attempts: 0,
  }
  window.localStorage.setItem(QUEUE_KEY, JSON.stringify([entry]))
}

function queueLength(): number {
  const raw = window.localStorage.getItem(QUEUE_KEY)
  const parsed: unknown = raw ? JSON.parse(raw) : []
  return Array.isArray(parsed) ? parsed.length : 0
}

describe('settings → waiting to be sent', () => {
  beforeEach(() => {
    mocks.net.mode = 'sent'
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('lists a waiting write, and sending it now empties the row', async () => {
    seedOneWrite()
    render(<OfflineQueueSection />)

    expect(screen.getByText('focus session')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Send now' }))

    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Sent that change.'))
    expect(screen.queryByText('focus session')).toBeNull()
    expect(queueLength()).toBe(0)
  })

  it('keeps the write and says so when the server still does not answer', async () => {
    mocks.net.mode = 'offline'
    seedOneWrite()
    render(<OfflineQueueSection />)

    fireEvent.click(screen.getByRole('button', { name: 'Send now' }))

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        'Still no answer from the server. It is still waiting.',
      ),
    )
    expect(screen.getByText('focus session')).toBeTruthy()
    expect(queueLength()).toBe(1)
  })

  it('drops a write the server refused instead of retrying it', async () => {
    mocks.net.mode = 'refused'
    seedOneWrite()
    render(<OfflineQueueSection />)

    fireEvent.click(screen.getByRole('button', { name: 'Send now' }))

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        'The server refused that change, so it was dropped.',
      ),
    )
    expect(queueLength()).toBe(0)
  })

  it('discards a waiting write on request, and says nothing was sent', async () => {
    seedOneWrite()
    render(<OfflineQueueSection />)

    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))

    expect(screen.getByRole('status').textContent).toBe('Discarded one waiting change.')
    expect(queueLength()).toBe(0)
    expect(screen.getByText('Nothing is waiting.')).toBeTruthy()
  })
})

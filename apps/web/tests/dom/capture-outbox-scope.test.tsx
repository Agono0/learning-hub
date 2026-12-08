/**
 * CAP-2: the offline capture outbox is tagged with the account the page is running under, and the
 * page that mounts the capture surface is what does the tagging (spec 17.06 CAP-007).
 *
 * The store's own rules are proved in `tests/capture-outbox-account.test.ts`; what this file proves
 * is the call site. Delete `useOutboxScope()` from the share page and the first test here fails,
 * because nothing else in the app calls `setOutboxScope`.
 *
 * The heavy children of the page are stubbed so this is a test of the page's wiring rather than of
 * the eight capture panels: `CaptureTools` is where those panels are mounted, and rendering them
 * here would pull camera, audio and scan code into a test about an account id.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

const { apiGet, session } = vi.hoisted(() => ({
  apiGet: vi.fn(async (path: string) =>
    path === '/api/me' ? { accountId: 'account-a' } : ({} as unknown),
  ),
  session: { kind: 'account' as 'account' | 'guest' | 'kiosk' },
}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...actual, apiGet }
})

vi.mock('../../src/lib/capture-session', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/capture-session')>()
  return { ...actual, sessionKind: () => session.kind }
})

vi.mock('../../src/components/capture/ShareStudio', () => ({ ShareStudio: () => null }))
vi.mock('../../src/components/capture/CaptureTools', () => ({ CaptureTools: () => null }))

import CaptureSharePage from '../../app/capture/share/page'
import { enqueueCapture } from '@learning-hub/core/capture'
import {
  OUTBOX_ACCOUNT,
  currentOutboxAccount,
  localOutboxStore,
  setOutboxScope,
} from '../../src/lib/capture-outbox-store'

beforeEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
  session.kind = 'account'
  apiGet.mockClear()
})

afterEach(() => {
  cleanup()
  setOutboxScope(null)
})

describe('the capture page scopes the outbox', () => {
  it('tags the queue with the signed-in account, not the device fallback', async () => {
    render(<CaptureSharePage />)

    // The page asks `/api/me` for the caller's own id and hands it to the store.
    await waitFor(() => expect(currentOutboxAccount()).toBe('account-a'))

    await enqueueCapture(localOutboxStore, {
      clientId: 'c1',
      accountId: OUTBOX_ACCOUNT,
      path: '/api/hud/capture',
      body: { text: 'made on account-a', sourceUrl: '' },
      now: Date.now(),
    })
    const rows = await localOutboxStore.list()
    expect(rows.map((row) => row.accountId)).toEqual(['account-a'])
  })

  it('marks a guest session instead of naming an account, so its rows leave with the session', async () => {
    session.kind = 'guest'
    render(<CaptureSharePage />)

    await waitFor(() => expect(currentOutboxAccount()).toBe(OUTBOX_ACCOUNT))

    await enqueueCapture(localOutboxStore, {
      clientId: 'g1',
      accountId: OUTBOX_ACCOUNT,
      path: '/api/hud/capture',
      body: { text: 'made as a guest', sourceUrl: '' },
      now: Date.now(),
    })
    const rows = await localOutboxStore.list()
    expect(rows.map((row) => row.sessionMark)).toEqual(['guest'])
    // A guest row keeps the anonymous tag; the mark is what a sign-out removes it by.
    expect(rows.map((row) => row.accountId)).toEqual([OUTBOX_ACCOUNT])
    // No request is made for a guest: there is no account to ask about.
    expect(apiGet).not.toHaveBeenCalledWith('/api/me')
  })
})

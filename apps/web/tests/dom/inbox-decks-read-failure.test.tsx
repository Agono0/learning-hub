/**
 * A failed decks read is not "no decks" on /inbox (#2396, #3055).
 *
 * Turning a capture into a card needs a deck, and the deck select is built from `/api/decks`. On
 * main the read was never checked for failure: the select held only its placeholder and submit said
 * "Choose a deck first", telling the person to pick from a list that did not load. A failed read now
 * renders the localized load failure with a retry in the card form; an account with no decks keeps
 * the plain empty select. This mounts the real page against a stubbed transport; no browser and no
 * Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as inboxEn } from '@learning-hub/core/i18n/catalogs/lanes/s6m-inbox'

const decks = { current: 'fail' as 'fail' | 'none' | 'one' }

const capture = {
  id: 11,
  text: 'A capture waiting for a deck',
  sourceUrl: null,
  sourceTitle: null,
  tags: [],
  createdAt: '2026-12-01T00:00:00.000Z',
  state: 'new',
  deferredUntil: null,
  acceptedRef: null,
  conversion: null,
}

const apiGet = vi.fn(async (path: string) => {
  if (path.startsWith('/api/decks')) {
    if (decks.current === 'fail') throw new Error('HTTP 500: {"error":"boom"}')
    return { decks: decks.current === 'none' ? [] : [{ id: 1, name: 'Anatomy' }] }
  }
  if (path.startsWith('/api/capture/items')) {
    return {
      items: path.includes('state=new') ? [capture] : [],
      counts: { new: 1, accepted: 0, deferred: 0, discarded: 0, clearedToday: 0 },
    }
  }
  if (path.startsWith('/api/snapshots'))
    return {
      workspaceId: 'w-1',
      setting: { keepSource: false, updatedAt: '2026-12-01T00:00:00.000Z', updatedBy: null },
      defaultKeepSource: false,
      explainerKey: 's6l.snapshot.settingExplainer',
      retentionDays: 30,
      items: [],
      totalBytes: 0,
    }
  return {}
})

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import InboxPage from '../../app/inbox/page'

async function openCardForm() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <InboxPage />
    </QueryClientProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: inboxEn['s6m.inbox.acceptCard'] }))
}

describe('/inbox card form: the decks read failed versus no decks', () => {
  beforeEach(() => {
    // The DOM config uses the classic JSX transform and this page does not import React itself.
    ;(globalThis as unknown as { React: unknown }).React = React
    window.localStorage.clear()
    apiGet.mockClear()
  })
  afterEach(cleanup)

  it('says the decks did not load and never shows the server text', async () => {
    decks.current = 'fail'
    await openCardForm()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('shows no failure for an account that really has no decks', async () => {
    decks.current = 'none'
    await openCardForm()

    await screen.findByText(inboxEn['s6m.inbox.chooseDeck'])
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('retries the read and then offers the decks', async () => {
    decks.current = 'fail'
    await openCardForm()
    const failure = await screen.findByTestId('localized-load-failure')

    decks.current = 'one'
    fireEvent.click(within(failure).getByRole('button'))

    expect(await screen.findByRole('option', { name: 'Anatomy' })).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})

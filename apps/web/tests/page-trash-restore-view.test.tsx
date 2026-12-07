/**
 * The trash view's policy restore (#3811), rendered with a workspace open.
 *
 * The control this adds is disabled until a workspace is known, and everything it shows - the
 * statement, the counts, the pages that stayed behind and why - exists only after a workspace
 * answers. A test that renders the view without one therefore renders the disabled control and
 * nothing else, which is what the first version of this test did and why it proved nothing. So the
 * workspace is stored before the render, the transport is a stub, and what is asserted is the call
 * the view makes and the answer it shows.
 *
 * The transport is a stub: this proves what the view sends and shows, not that the route answers
 * (deletion-restore-api.test.ts does, against a real handler).
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({
  get: vi.fn(),
  send: vi.fn(),
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { PageTrash } from '@/components/pages/PageTrash'

const ENTRY = {
  rootId: 'p-notes',
  operationId: 'op-1',
  title: 'Biology notes',
  kind: 'page',
  deletedAt: Date.UTC(2026, 11, 4, 9, 0, 0),
  pageCount: 3,
  daysLeft: 27,
  expired: false,
  restoreTo: 'original',
  missingParentId: null,
}

const STATEMENT =
  'This restores pages deleted in the last 30 days. Decks, cards and notes are not restored.'

function answer(restored: number) {
  return {
    restored: Array.from({ length: restored }, (_v, i) => ({ id: `p-${i}`, title: `Page ${i}` })),
    notRestored: [
      { id: 'p-old', title: 'Old syllabus', reason: 'older-than-window' },
      { id: 'p-anon', title: 'Shared scratch pad', reason: 'anonymised' },
    ],
    statement: STATEMENT,
  }
}

function mount() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PageTrash />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.setItem('pages-active-workspace', 'ws-1')
  stub.get.mockResolvedValue({ entries: [ENTRY] })
  stub.send.mockReset()
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  stub.get.mockReset()
})

describe('page trash restore with a workspace open', () => {
  it('asks the policy route for this workspace and shows what came back, what stayed and why', async () => {
    stub.send.mockResolvedValue(answer(2))
    mount()
    // The list only loads once a workspace is known, so waiting for a row is waiting for the
    // control to be live: querying the button first can catch the render before the effect ran.
    await screen.findByText('Biology notes')
    const button = screen.getAllByRole('button', { name: /restore/i })[0] as HTMLButtonElement
    // No jest-dom in this suite: the DOM property is the assertion.
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    await waitFor(() =>
      expect(stub.send).toHaveBeenCalledWith('/api/deletion-restore', 'POST', { workspaceId: 'ws-1' }),
    )
    expect(await screen.findByText(STATEMENT)).toBeTruthy()
    expect(await screen.findByText('2 restored, 2 left in the trash')).toBeTruthy()
    expect(await screen.findByText('older-than-window')).toBeTruthy()
    expect(await screen.findByText('anonymised')).toBeTruthy()
  })

  it('says plainly when nothing came back', async () => {
    stub.send.mockResolvedValue(answer(0))
    mount()
    fireEvent.click(await screen.findByRole('button', { name: /restore/i }))
    expect(await screen.findByText('0 restored, 2 left in the trash')).toBeTruthy()
    expect(await screen.findByText(STATEMENT)).toBeTruthy()
  })
})

/**
 * The note-card-link repair: the server's `confirm: true` must come from a person who saw the scope,
 * and the receipt must not silently stop at twenty lines.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { get, send } = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: send }))

import NoteCardLinksPage from '../../app/diagnostics/note-card-links/page'

const report = {
  checkedAt: '2026-12-05T02:00:00.000Z',
  limit: 200,
  summary: { cards: 4, bullets: 2, total: 6, reachedLimit: false },
  findings: {
    cardsWithoutNote: [1],
    cardsWithoutBullet: [2],
    bulletsWithoutCard: [3],
    reachedLimit: false,
  },
}

const repairResult = (lines: number) => ({
  cleared: { cards: 4, bullets: 2 },
  before: { cards: 4, bullets: 2, total: 6, reachedLimit: false },
  after: { cards: 0, bullets: 0, total: 0, reachedLimit: false },
  deferred: 0,
  record: Array.from({ length: lines }, (_, i) => `card ${i} -> note`),
})

function page() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <NoteCardLinksPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  get.mockReset()
  send.mockReset()
})
afterEach(cleanup)

describe('the repair', () => {
  it('asks before it writes, and sends the confirmation only after the press', async () => {
    get.mockResolvedValue(report)
    send.mockResolvedValue(repairResult(3))
    page()
    fireEvent.click(await screen.findByTestId('note-card-links-fix'))
    expect(send).not.toHaveBeenCalled()
    expect(screen.getByTestId('note-card-links-confirm')).toBeTruthy()
    fireEvent.click(screen.getByTestId('note-card-links-fix-confirm'))
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send).toHaveBeenCalledWith('/api/diagnostics/note-card-links', 'POST', { confirm: true })
    // The confirm step closes and the action row comes back.
    expect(await screen.findByTestId('note-card-links-recheck')).toBeTruthy()
    expect(screen.queryByTestId('note-card-links-confirm')).toBeNull()
  })

  it('cancelling writes nothing', async () => {
    get.mockResolvedValue(report)
    page()
    fireEvent.click(await screen.findByTestId('note-card-links-fix'))
    fireEvent.click(screen.getByTestId('note-card-links-fix-cancel'))
    expect(screen.queryByTestId('note-card-links-confirm')).toBeNull()
    expect(send).not.toHaveBeenCalled()
  })
})

describe('the receipt', () => {
  it('says how many lines it did not show', async () => {
    get.mockResolvedValue(report)
    send.mockResolvedValue(repairResult(25))
    page()
    fireEvent.click(await screen.findByTestId('note-card-links-fix'))
    fireEvent.click(screen.getByTestId('note-card-links-fix-confirm'))
    const more = await screen.findByTestId('note-card-links-record-more')
    expect(more.textContent).toContain('5')
  })
})

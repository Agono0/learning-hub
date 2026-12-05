/**
 * The note-card-link repair: the server's `confirm: true` must come from a person who saw the scope,
 * and the receipt must not silently stop at twenty lines.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

/**
 * The confirmation surface's controls, found by position rather than by their words: the modal
 * renders its close button first and `ConfirmDialog` renders cancel then confirm, so the last two
 * buttons in the dialog are the pair under test. Reading the copy here would tie the test to the
 * sentence instead of the behaviour.
 */
const confirmControl = (dialog: HTMLElement) => within(dialog).getAllByRole('button').at(-1)!
const cancelControl = (dialog: HTMLElement) => within(dialog).getAllByRole('button').at(-2)!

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
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('4')
    expect(dialog.textContent).toContain('2')
    fireEvent.click(confirmControl(dialog))
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send).toHaveBeenCalledWith('/api/diagnostics/note-card-links', 'POST', { confirm: true })
    // The question closes and the action row comes back.
    expect(await screen.findByTestId('note-card-links-recheck')).toBeTruthy()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('cancelling writes nothing', async () => {
    get.mockResolvedValue(report)
    page()
    fireEvent.click(await screen.findByTestId('note-card-links-fix'))
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(cancelControl(dialog))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(send).not.toHaveBeenCalled()
  })
})

describe('the receipt', () => {
  it('says how many lines it did not show', async () => {
    get.mockResolvedValue(report)
    send.mockResolvedValue(repairResult(25))
    page()
    fireEvent.click(await screen.findByTestId('note-card-links-fix'))
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(confirmControl(dialog))
    const more = await screen.findByTestId('note-card-links-record-more')
    expect(more.textContent).toContain('5')
  })
})

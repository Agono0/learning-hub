// @vitest-environment happy-dom
/**
 * The note/card link repair asks before it writes, and cancelling writes nothing (spec 22.9
 * REL-1001).
 *
 * The route takes `confirm: true` so a client cannot clear pointers by accident. The screen fills
 * that guard in by asking the reader, which means the cancel path is the guard: if cancelling still
 * sends the write, the question is decoration and the dead pointers are cleared without an answer.
 * The earlier version of this test drove the inline confirm block by its copy; this one reads the
 * dialog and asserts what cancelling did, not which words it used.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { get, send } = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: send }))

import NoteCardLinksPage from '../../app/diagnostics/note-card-links/page'

const report = {
  checkedAt: '2026-12-08T00:00:00.000Z',
  limit: 500,
  summary: { cards: 2, bullets: 1, total: 3, reachedLimit: false },
  findings: {
    cardsWithoutNote: [1, 2],
    cardsWithoutBullet: [],
    bulletsWithoutCard: [3],
    reachedLimit: false,
  },
}

const repairResult = {
  cleared: { cards: 2, bullets: 1 },
  before: report.summary,
  after: { cards: 0, bullets: 0, total: 0, reachedLimit: false },
  deferred: 0,
  record: ['card 1', 'card 2', 'bullet 3'],
}

function page() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <NoteCardLinksPage />
    </QueryClientProvider>,
  )
}

/** The question the screen asks before it writes, or null while none is open. */
function dialog() {
  return screen.queryByRole('alertdialog')
}

beforeEach(() => {
  window.localStorage.clear()
  get.mockReset()
  send.mockReset()
  get.mockResolvedValue(report)
  send.mockResolvedValue(repairResult)
})
afterEach(cleanup)

describe('the note/card link repair', () => {
  it('asks before it writes, and cancelling writes nothing', async () => {
    page()
    const fix = await screen.findByTestId('note-card-links-fix')
    fireEvent.click(fix)

    const question = await waitFor(() => {
      const open = dialog()
      if (!open) throw new Error('no question')
      return open
    })
    const cancel = within(question)
      .getAllByRole('button')
      .find((button) => button.className.includes('btn-secondary'))
    expect(cancel).toBeTruthy()
    fireEvent.click(cancel as HTMLElement)

    await waitFor(() => expect(dialog()).toBeNull())
    // The guard is the cancel path: a write here clears the pointers without an answer.
    expect(send).not.toHaveBeenCalled()
    // And the screen is where it was: the action that was offered is still offered.
    expect(screen.getByTestId('note-card-links-fix')).toBeTruthy()
  })

  it('writes only once the question is answered yes, with the route guard filled in', async () => {
    page()
    fireEvent.click(await screen.findByTestId('note-card-links-fix'))

    const question = await waitFor(() => {
      const open = dialog()
      if (!open) throw new Error('no question')
      return open
    })
    // The dialog's footer puts the action last; the header's close control is not it.
    const buttons = within(question).getAllByRole('button')
    fireEvent.click(buttons[buttons.length - 1])

    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send.mock.calls[0]).toEqual(['/api/diagnostics/note-card-links', 'POST', { confirm: true }])
    await waitFor(() => expect(dialog()).toBeNull())
  })
})

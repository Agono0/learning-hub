/**
 * The comment inbox does not lie about what it did (COL-029, #2473 C2).
 *
 * Two states were wrong: a "load more" that failed replaced the fifty rows already
 * on screen with an error panel and then reloaded from the top, and a read receipt
 * that failed left the row looking read while the server still had it unread.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const h = vi.hoisted(() => ({
  failAppend: false,
  failReceipt: false,
  asked: [] as string[],
  sent: [] as unknown[],
}))

const row = (id: string, unread: boolean) => ({
  threadId: id,
  pageId: `p-${id}`,
  pageTitle: `Page ${id}`,
  preview: 'a comment',
  commentCount: 2,
  resolved: false,
  lastActivityAt: 1_760_000_000_000,
  memberships: ['all'],
  unread,
})

const FIRST = [row('t1', true), row('t2', false)]
const SECOND = [row('t3', false), row('t4', false)]

vi.mock('@/lib/pages-api', () => ({
  pagesRequest: async () => ({ workspaces: [{ id: 'w1' }] }),
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      h.asked.push(path)
      const offset = Number(new URL(`http://x${path}`).searchParams.get('offset') ?? '0')
      if (offset > 0) {
        if (h.failAppend) throw new Error('append failed')
        return { entries: SECOND, hasMore: false, nextOffset: 4, unread: 1, counts: { all: 4 } }
      }
      return { entries: FIRST, hasMore: true, nextOffset: 2, unread: 1, counts: { all: 4 } }
    },
    apiSend: async (path: string, method: string, body: unknown) => {
      h.sent.push({ path, method, body })
      if (h.failReceipt) throw new Error('receipt failed')
      return {}
    },
  }
})

import { CommentsInbox } from '@/components/comments/CommentsInbox'

beforeEach(() => {
  h.failAppend = false
  h.failReceipt = false
  h.asked.length = 0
  h.sent.length = 0
  window.localStorage.setItem('pages-active-workspace', 'w1')
})

afterEach(cleanup)

describe('CommentsInbox', () => {
  it('keeps the rows on screen when "load more" fails, and resumes at the offset it stopped at', async () => {
    render(<CommentsInbox />)
    await screen.findByTestId('inbox-row-t1')
    h.failAppend = true
    fireEvent.click(screen.getByRole('button', { name: /load more/i }))
    await screen.findByRole('alert')
    // The two rows that were already read are still there.
    expect(screen.getByTestId('inbox-row-t1')).toBeTruthy()
    expect(screen.getByTestId('inbox-row-t2')).toBeTruthy()
    // The retry asks for the offset that failed, not offset 0.
    h.failAppend = false
    h.asked.length = 0
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    await screen.findByTestId('inbox-row-t3')
    expect(h.asked.every((p) => p.includes('offset=2'))).toBe(true)
    expect(screen.getByTestId('inbox-row-t1')).toBeTruthy()
  })

  it('puts the row back when the read receipt does not land', async () => {
    h.failReceipt = true
    render(<CommentsInbox />)
    const link = await screen.findByTestId('inbox-row-t1')
    expect(link.getAttribute('data-unread')).toBe('true')
    fireEvent.click(link)
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    // Still unread, because the server never heard about it.
    expect(screen.getByTestId('inbox-row-t1').getAttribute('data-unread')).toBe('true')
  })
})

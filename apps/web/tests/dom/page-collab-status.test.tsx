/**
 * The page's collaboration status wired to the op log: a quiet log renders nothing at all, a refused
 * read shows the taxonomy's sentence and its one action, and the retry action asks the log again.
 * `fetch` is stubbed, so the real transport path runs without a server.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { PageCollabStatus } from '../../src/components/collab/PageCollabStatus'

const t = createTranslator('en').t

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const quietPage = { ok: true, ops: [], lastSeq: 0, nextAfter: 0, hasMore: false }

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('PageCollabStatus', () => {
  it('renders nothing at all when the op log is empty', async () => {
    const fetchMock = vi.fn(async () => json(quietPage))
    vi.stubGlobal('fetch', fetchMock)
    const { container } = render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(screen.queryByTestId('collab-status')).toBeNull()
    expect(container.innerHTML).toBe('')
  })

  it('shows the taxonomy sentence and action when the read is refused', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ code: 'page_forbidden' }, 403)))
    render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    const notice = await screen.findByTestId('collab-error-notice')
    expect(notice.textContent).toContain('You no longer have access to this page.')
    expect(notice.textContent).toContain('Leave this page')
  })

  it('asks the log again when the person retries', async () => {
    const fetchMock = vi.fn(async () => json({ code: 'op_too_large' }, 413))
    vi.stubGlobal('fetch', fetchMock)
    render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    const notice = await screen.findByTestId('collab-error-notice')
    expect(notice.textContent).toContain('Try again')
    const before = fetchMock.mock.calls.length
    fireEvent.click(screen.getByText('Try again'))
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(before))
  })
})

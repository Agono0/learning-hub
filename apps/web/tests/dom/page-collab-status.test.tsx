/**
 * The page's collaboration status reads the session the editor already runs, and opens none of its
 * own. These tests publish into the status store the way `useCollabSession` does and check what the
 * status line shows. `fetch` is stubbed in every test to prove this component never touches the op
 * log itself: the second-session defect the merger flagged cannot come back unnoticed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import type { Op } from '@learning-hub/core/collab-merge'
import { PageCollabStatus } from '../../src/components/collab/PageCollabStatus'
import { pageStatusKey, publishCollabStatus } from '../../src/components/collab/collab-status-store'

const t = createTranslator('en').t
const ar = createTranslator('ar').t
const key = pageStatusKey('w1', 'p1')

const textOp = (block: string, replica: string) =>
  ({ k: 'ti', block, id: { c: 1, r: replica, s: 0 }, at: 0, text: 'x' }) as unknown as Op

const quiet = () =>
  publishCollabStatus(key, {
    status: 'off',
    localOps: [],
    remoteOps: [],
    seq: 0,
    report: null,
    divergence: null,
    errorCode: null,
    retry: null,
  })

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  quiet()
})

describe('PageCollabStatus', () => {
  it('renders nothing and never reads the op log on a quiet page', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const { container } = render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    expect(screen.queryByTestId('collab-status')).toBeNull()
    expect(container.innerHTML).toBe('')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("shows the taxonomy sentence and action for the session's failed sync", () => {
    vi.stubGlobal('fetch', vi.fn())
    render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    act(() => {
      publishCollabStatus(key, { status: 'failed', errorCode: 'page_forbidden' })
    })
    const notice = screen.getByTestId('collab-error-notice')
    expect(notice.textContent).toContain('You no longer have access to this page.')
    expect(notice.textContent).toContain('Leave this page')
  })

  it('asks the session to sync again when the person retries', () => {
    vi.stubGlobal('fetch', vi.fn())
    const retry = vi.fn()
    render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    act(() => {
      publishCollabStatus(key, { status: 'failed', errorCode: 'op_too_large', retry })
    })
    fireEvent.click(screen.getByText('Try again'))
    expect(retry).toHaveBeenCalledTimes(1)
  })

  it('shows the merge notice when one sync both sent and received ops', () => {
    vi.stubGlobal('fetch', vi.fn())
    render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    act(() => {
      publishCollabStatus(key, {
        status: 'live',
        localOps: [textOp('b1', 'r1')],
        remoteOps: [textOp('b2', 'r2')],
        seq: 7,
        report: { pushed: 1, pulled: 1, pending: 0, divergence: null },
      })
    })
    expect(screen.getByTestId('collab-merge-notice')).toBeTruthy()
  })

  it('reports the divergence a reconnect found, in both locales (COL-010 rule 7)', () => {
    vi.stubGlobal('fetch', vi.fn())
    const { unmount } = render(<PageCollabStatus workspaceId="w1" pageId="p1" t={t} />)
    act(() => {
      publishCollabStatus(key, { status: 'live', divergence: { diverged: true, counter: 2 } })
    })
    expect(screen.getByTestId('collab-divergence').textContent).toContain(
      'Reconnected after 2 divergences; this page now shows the server version',
    )
    unmount()

    render(<PageCollabStatus workspaceId="w1" pageId="p1" t={ar} />)
    act(() => {
      publishCollabStatus(key, { status: 'live', divergence: { diverged: true, counter: 1 } })
    })
    expect(screen.getByTestId('collab-divergence').textContent).toContain('نسخة الخادم')
  })
})

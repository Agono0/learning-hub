/**
 * Trashing a page told the person nothing.
 *
 * `onTrash` deleted the page, closed it if it was open, refreshed the tree, and stopped there. The
 * page left the tree, which is exactly what a refresh that dropped it for any other reason looks
 * like, and nothing on screen said it had gone to the trash or that it could come back. Its
 * neighbours in the same file already speak: `onMove` sets `pagesWs.moved` and `onCopyLink` sets
 * `pagesWs.copied` or an error.
 *
 * The trash now says so. This test drives the handler with a stub host, because the notice is the
 * handler's own output and the workspace only renders what it is handed.
 */
import { describe, expect, it, vi } from 'vitest'

const { pagesRequest } = vi.hoisted(() => ({ pagesRequest: vi.fn() }))
vi.mock('@/lib/pages-api', () => ({ pagesRequest }))

import type { Page } from '@learning-hub/core/pages/index'
import { pageTreeActions, type PageTreeActionHost } from '../src/components/pages/usePageTreeActions'

function makeHost(overrides: Partial<PageTreeActionHost> = {}) {
  const host: PageTreeActionHost = {
    pages: [{ id: 'p1', locked: false }] as unknown as readonly Page[],
    workspaceId: 'ws-1',
    openId: 'p1',
    action: (fn: () => Promise<void>) => fn(),
    refresh: vi.fn(async () => {}),
    mayLeave: async () => true,
    openPage: vi.fn(),
    navigatePage: vi.fn(),
    ask: async () => true,
    closeOpenPage: vi.fn(),
    setNotice: vi.fn(),
    setError: vi.fn(),
    tr: (key: string) => key,
    ...overrides,
  }
  return host
}

describe('trashing a page', () => {
  it('says the page went to the trash instead of removing it silently', async () => {
    pagesRequest.mockResolvedValue({ ok: true })
    const host = makeHost()

    await pageTreeActions(host).onTrash('p1')

    await vi.waitFor(() => expect(host.setNotice).toHaveBeenCalledWith('pagesWs.trashed'))
    expect(pagesRequest).toHaveBeenCalledWith('pages/p1', 'ws-1', 'DELETE')
    expect(host.closeOpenPage).toHaveBeenCalled()
  })

  it('says nothing when the confirm is declined', async () => {
    pagesRequest.mockClear()
    const host = makeHost({ ask: async () => false })

    await pageTreeActions(host).onTrash('p1')

    expect(pagesRequest).not.toHaveBeenCalled()
    expect(host.setNotice).not.toHaveBeenCalled()
  })

  it('says nothing about a locked page, which cannot be trashed at all', async () => {
    pagesRequest.mockClear()
    const host = makeHost({
      pages: [{ id: 'p1', locked: true }] as unknown as readonly Page[],
    })

    await pageTreeActions(host).onTrash('p1')

    expect(pagesRequest).not.toHaveBeenCalled()
    expect(host.setNotice).not.toHaveBeenCalled()
  })
})

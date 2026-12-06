/**
 * A print sheet whose blocks could not be read says so (page audit of `/pages/print`, finding A1).
 *
 * The page read and the blocks read are two different reads: the page read gives the sheet its name
 * and its Markdown, the blocks read gives it the content the canvas shows. When only the blocks read
 * fails, the sheet used to print with the page's name and no content, which is a valid-looking print
 * of an empty page. What this holds: the failure is named above the sheets, the sheet still prints,
 * and a successful blocks read leaves the warning absent.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const pagesRequest = vi.fn()
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...args),
}))
const fetchPageBlocks = vi.fn()
vi.mock('@/lib/blocks-api', () => ({
  fetchPageBlocks: (...args: unknown[]) => fetchPageBlocks(...args),
}))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...original,
    useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
  }
})

import { PrintView } from '@/components/pages/PrintView'
import { createAppTranslator } from '@/lib/app-translator'

/** The app's own translator, so the expected sentence is read from the catalog, not typed here. */
const t = createAppTranslator('en', 'latn')

const at = (url: string) => window.history.replaceState({}, '', url)

const page = (id: string, title: string) => ({
  id,
  workspaceId: 'w-1',
  parentId: null,
  title,
  icon: null,
  cover: null,
  properties: {},
  position: 'a0',
  locked: false,
  width: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  deletedRootId: null,
})

const sheets = () =>
  Array.from(document.querySelectorAll('[data-testid="print-sheets"] > article')) as HTMLElement[]

/** The page sheet arrives in its own chunk, so the wait is the test timeout. */
const sheetReady = () => waitFor(() => expect(sheets()).toHaveLength(1), { timeout: 15000 })

beforeEach(() => {
  window.localStorage.clear()
  pagesRequest.mockImplementation(async (path: string) => {
    // A page read is `pages/<id>`; the list read is the bare `pages`.
    if (path.includes('/')) {
      return {
        page: { title: 'Fractions', footer: null, headerDate: null },
        markdown: 'One half is 1/2.',
      }
    }
    return { pages: [page('p-1', 'Fractions')] }
  })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    height: 400,
    width: 700,
    top: 0,
    left: 0,
    bottom: 400,
    right: 700,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  pagesRequest.mockReset()
  fetchPageBlocks.mockReset()
  at('/')
})

describe('the print view when only the blocks read fails', () => {
  it('names the missing content above the sheets instead of printing an empty page', async () => {
    at('/pages/print?pageId=p-1&workspaceId=w-1')
    fetchPageBlocks.mockRejectedValue(new Error('blocks read failed'))
    render(<PrintView />)
    const warning = await screen.findByText(t.t('vault.print.blocksFailed', { count: 1 }))
    expect(warning.getAttribute('role')).toBe('alert')
    // The sheet still prints: the page's own name and Markdown were readable.
    await sheetReady()
  })

  it('prints no warning when the blocks read succeeds', async () => {
    at('/pages/print?pageId=p-1&workspaceId=w-1')
    fetchPageBlocks.mockResolvedValue([])
    render(<PrintView />)
    await sheetReady()
    expect(screen.queryByText(t.t('vault.print.blocksFailed', { count: 1 }))).toBeNull()
  })
})

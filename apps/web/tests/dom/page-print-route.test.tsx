/**
 * The page print route: a person opens it with a page id and the sheets they get are planned.
 *
 * This is the only route a page reaches paper through. The stack it prints comes from PrintSheets'
 * own planner rather than from a body renderer the caller passes in, so a page that only has
 * Markdown prints its planned sheet and its number is its place in the whole stack. A route that
 * prints nothing, or one that goes back to a caller-supplied body, fails here rather than on
 * someone's printer.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

const pagesRequest = vi.fn()
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...args),
}))
// A page with no blocks is the case the planner owns; the block tree is c3's own subject.
const fetchPageBlocks = vi.fn()
vi.mock('@/lib/blocks-api', () => ({
  fetchPageBlocks: (...args: unknown[]) => fetchPageBlocks(...args),
}))
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
}))

import PrintPage from '../../app/pages/print/page'

// The route module carries no React import of its own; under this transform JSX compiles to
// React.createElement, so the global the route reads is the one this test supplies.
;(globalThis as unknown as { React: typeof React }).React = React

const page = (id: string, title: string, parentId: string | null, position: string) => ({
  id,
  workspaceId: 'ws-1',
  parentId,
  kind: 'page',
  title,
  icon: null,
  cover: null,
  properties: {},
  position,
  locked: false,
  width: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  deletedRootId: null,
})

const detail = (title: string, markdown: string) => ({
  page: { title, footer: null, headerDate: null },
  markdown,
})

beforeEach(() => {
  window.history.replaceState({}, '', '/pages/print?workspaceId=ws-1&pageId=root&subpages=1')
  fetchPageBlocks.mockResolvedValue([])
  pagesRequest.mockImplementation(async (path: string) => {
    if (path === 'pages') {
      return {
        pages: [page('root', 'Fractions', null, 'a0'), page('kid', 'Decimals', 'root', 'a1')],
      }
    }
    if (path === 'pages/root') return detail('Fractions', '# Fractions\n\nOne half is written 1/2.')
    if (path === 'pages/kid') return detail('Decimals', '# Decimals\n\nOne half is written 0.5.')
    return {}
  })
})

afterEach(() => {
  cleanup()
  pagesRequest.mockReset()
  fetchPageBlocks.mockReset()
  window.history.replaceState({}, '', '/')
})

const sheets = () =>
  Array.from(document.querySelectorAll('[data-testid="print-sheets"] > article')) as HTMLElement[]
const stylesheet = () =>
  Array.from(document.querySelectorAll('style'))
    .map((s) => s.textContent ?? '')
    .join('\n')

describe('the page print route', () => {
  it('prints a planned sheet for every page the reader asked for', async () => {
    render(<PrintPage />)
    await waitFor(() => expect(sheets()).toHaveLength(2))
    expect(sheets()[0]!.textContent).toContain('One half is written 1/2.')
    expect(sheets()[1]!.textContent).toContain('One half is written 0.5.')
  })

  it('prints the planned sheet for a page that has blocks, rather than the block tree', async () => {
    // A page with blocks on it is still paper the planner owns: the sheet prints the page's own
    // words, and the block tree stays a screen surface.
    fetchPageBlocks.mockResolvedValue([
      {
        id: 'b1',
        pageId: 'root',
        parentId: null,
        type: 'text',
        props: {},
        text: [{ t: 'A block only the editor shows' }],
        position: 'a0',
        createdAt: 0,
        updatedAt: 0,
        deletedAt: null,
      },
    ])
    render(<PrintPage />)
    await waitFor(() => expect(sheets()).toHaveLength(2))
    expect(sheets()[0]!.textContent).toContain('One half is written 1/2.')
    expect(sheets()[0]!.textContent).not.toContain('A block only the editor shows')
  })

  it('numbers the sheets through the whole stack, not once per page', async () => {
    render(<PrintPage />)
    await waitFor(() => expect(sheets()).toHaveLength(2))
    // One named page rule per sheet, and a footer that counts the stack rather than restarting.
    expect(stylesheet()).toContain('@page lhsheet-1')
    expect(stylesheet()).toContain('counter(pages)')
    expect(stylesheet()).toContain('counter(page)')
  })
})

/**
 * Search inside the open document, as the reader shows it (spec 18/15 TLR-004).
 *
 * The route tests prove what the server finds; this proves the surface: a hint under three characters, a
 * grouped list with the match marked, a recognized hit labeled with its band and the one sentence about
 * recognized text, "no text yet" on a scan, a jump that opens the right page and marks the match in its
 * text, and next and previous that wrap.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const routes: Record<string, unknown> = {}
const searchResponse = vi.fn<(q: string) => unknown>()
const apiGet = vi.fn(async (path: string, query?: Record<string, string>) => {
  if (path.endsWith('/search')) return searchResponse(query?.q ?? '')
  return routes[path] ?? {}
})

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, Record<string, string>?])),
    apiSend: async () => ({}),
  }
})

import { PdfReader } from '../../src/ui/PdfReader'
import { DocTextSearch } from '../../src/components/reading/DocTextSearch'
import { createAppTranslator } from '../../src/lib/app-translator'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as arTextSearch } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5a-textsearch.ar'
import { ar as arOcrLayer } from '@learning-hub/core/i18n/catalogs/lanes/l18-ocr-text-layer.ar'

const DOC = 11
const PAGE_ONE = 'The cell wall is rigid.'
const PAGE_TWO = 'Notes on the cell membrane and the nucleus.'

function openDocument() {
  routes[`/api/reader/documents/${DOC}/position`] = {
    position: { page: 1, fraction: 0, pageCount: 2, mode: 'scroll' },
  }
  routes[`/api/reader/documents/${DOC}/pages`] = {
    pages: [
      { page: 1, text: PAGE_ONE, state: 'text', confidence: 1 },
      { page: 2, text: PAGE_TWO, state: 'text', confidence: 1 },
    ],
  }
  routes[`/api/reader/documents/${DOC}/bookmarks`] = { bookmarks: [] }
  routes['/api/reader/highlights'] = { highlights: [] }
  routes[`/api/reader/documents/${DOC}/outline`] = { outline: null }
  routes[`/api/ink/pdf-page/${DOC}-1/strokes`] = { strokes: [] }
  routes[`/api/ink/pdf-page/${DOC}-2/strokes`] = { strokes: [] }
}

const ok = (groups: unknown[], total: number, extra: Record<string, unknown> = {}) => ({
  status: 'ok',
  total,
  stalePages: [],
  groups,
  ...extra,
})
const nativeHit = (context: string, matchStart: number, offset: number) => ({
  kind: 'native',
  context,
  matchStart,
  matchLength: 4,
  offset,
  box: null,
})

beforeEach(() => {
  window.localStorage.clear()
  apiGet.mockClear()
  searchResponse.mockReset()
  for (const key of Object.keys(routes)) delete routes[key]
})
afterEach(() => cleanup())

async function openFind() {
  fireEvent.click(await screen.findByTestId('reader-find-toggle'))
  return screen.getByTestId('doc-text-search-input') as HTMLInputElement
}
const type = async (input: HTMLInputElement, value: string) => {
  fireEvent.change(input, { target: { value } })
}

describe('find in document', () => {
  it('gives a hint under three characters and asks the server nothing', async () => {
    openDocument()
    render(<PdfReader documentId={DOC} title="Biology" />)
    const input = await openFind()
    await type(input, 'ce')
    expect(await screen.findByText(/at least 3 characters|s5\.rv5a/)).toBeTruthy()
    expect(searchResponse).not.toHaveBeenCalled()
  })

  it('lists matches grouped by page and jumps to the page and marks the match in its text', async () => {
    openDocument()
    searchResponse.mockReturnValue(
      ok(
        [
          { page: 1, count: 1, hits: [nativeHit(PAGE_ONE, 4, 4)] },
          { page: 2, count: 1, hits: [nativeHit(PAGE_TWO, 13, 13)] },
        ],
        2,
      ),
    )
    render(<PdfReader documentId={DOC} title="Biology" />)
    const input = await openFind()
    await type(input, 'cell')
    const hits = await screen.findAllByTestId('doc-text-search-hit')
    expect(hits).toHaveLength(2)
    expect(hits[0]!.getAttribute('data-page')).toBe('1')
    expect(screen.getByTestId('doc-text-search-count').textContent).toContain('2 matches')

    fireEvent.click(hits[1]!)
    const mark = await screen.findByTestId('reader-jump-mark')
    expect(mark.textContent).toBe('cell')
    expect((screen.getByTestId('reader-page-field') as HTMLInputElement).value).toBe('2')
    expect(screen.getByTestId('reader-page-text').textContent).toBe(PAGE_TWO)
    expect(hits[1]!.getAttribute('aria-current')).toBe('true')
  })

  it('steps with next and previous, wrapping at both ends', async () => {
    openDocument()
    searchResponse.mockReturnValue(
      ok(
        [
          { page: 1, count: 1, hits: [nativeHit(PAGE_ONE, 4, 4)] },
          { page: 2, count: 1, hits: [nativeHit(PAGE_TWO, 13, 13)] },
        ],
        2,
      ),
    )
    render(<PdfReader documentId={DOC} title="Biology" />)
    await type(await openFind(), 'cell')
    await screen.findAllByTestId('doc-text-search-hit')
    const page = () => (screen.getByTestId('reader-page-field') as HTMLInputElement).value
    fireEvent.click(screen.getByTestId('doc-text-search-next'))
    await waitFor(() => expect(page()).toBe('1'))
    fireEvent.click(screen.getByTestId('doc-text-search-next'))
    await waitFor(() => expect(page()).toBe('2'))
    fireEvent.click(screen.getByTestId('doc-text-search-next'))
    await waitFor(() => expect(page()).toBe('1'))
    fireEvent.click(screen.getByTestId('doc-text-search-prev'))
    await waitFor(() => expect(page()).toBe('2'))
  })

  it('says a scan has no text yet, and a missing word is no match', async () => {
    openDocument()
    searchResponse.mockReturnValueOnce({
      status: 'no-text-yet',
      total: 0,
      stalePages: [],
      groups: [],
    })
    render(<PdfReader documentId={DOC} title="Biology" />)
    await type(await openFind(), 'cell')
    await waitFor(() =>
      expect(screen.getByTestId('doc-text-search-status').textContent).toMatch(/no text yet/i),
    )

    searchResponse.mockReturnValueOnce(ok([], 0))
    await type(screen.getByTestId('doc-text-search-input') as HTMLInputElement, 'zebra')
    await waitFor(() =>
      expect(screen.getByTestId('doc-text-search-status').textContent).toMatch(
        /No match for "zebra"/,
      ),
    )
  })

  it('labels a recognized hit with its band and shows the recognized sentence once', async () => {
    openDocument()
    searchResponse.mockReturnValue(
      ok(
        [
          {
            page: 1,
            count: 2,
            hits: [
              {
                ...nativeHit('Photosynthesis converts light', 15, 15),
                kind: 'recognized',
                band: 'medium',
                noteKey: 'read.ocr.note.recognized',
              },
              {
                ...nativeHit('converts again', 0, 40),
                kind: 'recognized',
                band: 'low',
                noteKey: 'read.ocr.note.recognized',
              },
            ],
          },
        ],
        2,
      ),
    )
    render(<PdfReader documentId={DOC} title="Biology" />)
    await type(await openFind(), 'converts')
    const marks = await screen.findAllByTestId('doc-text-search-recognized')
    expect(marks.map((m) => m.textContent)).toEqual([
      'Recognized text · Medium confidence',
      'Recognized text · Low confidence',
    ])
    expect(screen.getAllByTestId('doc-text-search-note')).toHaveLength(1)
    expect(screen.getByTestId('doc-text-search-note').textContent).toMatch(
      /recognized from a scanned page/,
    )
  })

  it('reports a failed search with a retry', async () => {
    openDocument()
    searchResponse.mockImplementationOnce(() => {
      throw new Error('boom')
    })
    searchResponse.mockReturnValueOnce(
      ok([{ page: 1, count: 1, hits: [nativeHit(PAGE_ONE, 4, 4)] }], 1),
    )
    render(<PdfReader documentId={DOC} title="Biology" />)
    await type(await openFind(), 'cell')
    const alert = await screen.findByRole('alert')
    fireEvent.click(alert.querySelector('button')!)
    expect(await screen.findAllByTestId('doc-text-search-hit')).toHaveLength(1)
  })
})

describe('Arabic', () => {
  it('renders the surface in Arabic, right to left, with no raw keys', async () => {
    registerCatalog('ar', { ...arTextSearch, ...arOcrLayer })
    const { t } = createAppTranslator('ar', 'auto')
    const fetchSearch = async () =>
      ok([{ page: 3, count: 1, hits: [nativeHit('كتاب العلم مفيد', 5, 5)] }], 1) as never
    render(
      <DocTextSearch
        documentId={1}
        t={t}
        dir="rtl"
        onJump={() => undefined}
        fetchSearch={fetchSearch}
      />,
    )
    const input = screen.getByTestId('doc-text-search-input') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'العلم' } })
    await screen.findAllByTestId('doc-text-search-hit')
    const root = screen.getByTestId('doc-text-search')
    expect(root.getAttribute('dir')).toBe('rtl')
    expect(root.textContent).not.toMatch(/s5\.rv5a|read\.ocr/)
    expect(root.textContent).toContain('الصفحة')
  })
})

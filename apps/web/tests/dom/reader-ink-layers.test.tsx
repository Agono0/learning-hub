/**
 * The reader's page as a stack of layers, and a scan that says so (spec 18/21 LYR-001, LYR-005; 18/15
 * TLR-001; 18/20 IRQ-007).
 *
 * The route and core tests prove the rules; this proves the page a person opens reads them: six layer rows
 * with counts, the words above the ink, a hidden kind that names itself and can be brought back, a scan
 * that says it is one once and answers an empty search honestly, and a page with thousands of strokes drawn
 * as a picture instead of an interactive pad.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const routes: Record<string, unknown> = {}
const apiGet = vi.fn(async (path: string) => routes[path] ?? {})
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { encodeStroke, type InkStroke } from '@learning-hub/core/ink/index'
import { PdfReader } from '../../src/ui/PdfReader'

const stroke = (id: string): InkStroke => ({
  id,
  kind: 'pen',
  color: '#111111',
  width: 2,
  points: [
    { x: 1, y: 2, p: 0.5, t: 0 },
    { x: 3, y: 4, p: 0.6, t: 10 },
  ],
})
const stored = (id: string) => ({ id, payload: encodeStroke(stroke(id)) })

const DOC = 7

function textDocument() {
  routes[`/api/reader/documents/${DOC}/position`] = {
    position: { page: 1, fraction: 0, pageCount: 2, mode: 'scroll' },
  }
  routes[`/api/reader/documents/${DOC}/pages`] = {
    pages: [
      { page: 1, text: 'The first page of the chapter.', state: 'text', confidence: 1 },
      { page: 2, text: 'The second page of the chapter.', state: 'text', confidence: 1 },
    ],
  }
  routes[`/api/reader/documents/${DOC}/bookmarks`] = { bookmarks: [] }
  routes['/api/reader/highlights'] = {
    highlights: [
      {
        key: 'h1',
        blockPath: 'p1',
        quote: 'first page',
        color: 'yellow',
        note: null,
        status: 'ok',
      },
    ],
  }
  routes[`/api/reader/documents/${DOC}/outline`] = { outline: null }
  routes[`/api/ink/pdf-page/${DOC}-1/strokes`] = { strokes: [stored('s1'), stored('s2')] }
  routes[`/api/ink/pdf-page/${DOC}-2/strokes`] = { strokes: [] }
}

const rowsByKind = () => {
  const out = new Map<string, HTMLElement>()
  for (const row of Array.from(document.querySelectorAll<HTMLElement>('[data-layer-kind]'))) {
    out.set(row.dataset.layerKind ?? '', row)
  }
  return out
}

beforeEach(() => {
  window.localStorage.clear()
  for (const key of Object.keys(routes)) delete routes[key]
})
afterEach(() => cleanup())

describe('the layer stack on the page', () => {
  it('lists the six kinds top first with their counts, and the words sit above the ink', async () => {
    textDocument()
    render(<PdfReader documentId={DOC} title="A chapter" />)
    await waitFor(() => expect(screen.getByTestId('reader-page-text')).toBeTruthy())

    const kinds = Array.from(document.querySelectorAll<HTMLElement>('[data-layer-kind]')).map(
      (row) => row.dataset.layerKind,
    )
    expect(kinds).toEqual(['text', 'ink', 'highlights', 'images', 'background', 'template'])

    const rows = rowsByKind()
    expect(rows.get('text')?.dataset.layerCount).toBe('1')
    expect(rows.get('ink')?.dataset.layerCount).toBe('2')
    expect(rows.get('highlights')?.dataset.layerCount).toBe('1')
    expect(rows.get('images')?.dataset.layerCount).toBe('0')
    expect(rows.get('template')?.dataset.layerCount).toBe('1')
    // The template is the page, so it has no visibility toggle.
    expect(screen.queryByTestId('reader-layer-toggle-template')).toBeNull()

    // Open the ink layer and compare the two stacking positions the model fixes.
    fireEvent.click(screen.getByTestId('reader-ink-toggle'))
    const textLayer = await screen.findByTestId('reader-page-text')
    const inkLayer = await screen.findByTestId('reader-ink-layer')
    expect(Number(textLayer.dataset.layerZ)).toBeGreaterThan(Number(inkLayer.dataset.layerZ))
    expect(inkLayer.dataset.layer).toBe('ink')
  })

  it('hides a kind, names it in a banner, brings it back, and keeps a pinned hiding on this device', async () => {
    textDocument()
    render(<PdfReader documentId={DOC} title="A chapter" />)
    await waitFor(() => expect(screen.getByTestId('reader-layer-rows')).toBeTruthy())
    fireEvent.click(screen.getByTestId('reader-ink-toggle'))
    await screen.findByTestId('reader-ink-layer')

    fireEvent.click(screen.getByTestId('reader-layer-toggle-ink'))
    const banner = await screen.findByTestId('reader-layer-hidden-banner')
    expect(banner.dataset.hiddenKinds).toBe('ink')
    expect(banner.textContent ?? '').toMatch(/Ink|s5ink\./)
    expect(screen.queryByTestId('reader-ink-layer')).toBeNull()
    expect(screen.getByTestId('reader-layer-toggle-ink').getAttribute('aria-pressed')).toBe('true')
    // Unpinned hiding is this page's business only: nothing was written for the next visit.
    expect(window.localStorage.getItem('reader.layers.hidden')).toBeNull()

    fireEvent.click(screen.getByTestId('reader-layer-pin'))
    await waitFor(() =>
      expect(window.localStorage.getItem('reader.layers.hidden')).toContain('"ink"'),
    )

    fireEvent.click(screen.getByTestId('reader-layer-show-all'))
    await waitFor(() => expect(screen.queryByTestId('reader-layer-hidden-banner')).toBeNull())
    expect(screen.getByTestId('reader-ink-layer')).toBeTruthy()
  })

  it('draws a page with thousands of strokes as a picture and says why', async () => {
    textDocument()
    routes[`/api/ink/pdf-page/${DOC}-1/strokes`] = {
      strokes: Array.from({ length: 2001 }, (_, i) => stored(`s${i}`)),
    }
    render(<PdfReader documentId={DOC} title="A dense page" />)
    await waitFor(() => expect(screen.getByTestId('reader-page-text')).toBeTruthy())
    fireEvent.click(screen.getByTestId('reader-ink-toggle'))
    expect(await screen.findByTestId('reader-ink-picture')).toBeTruthy()
    const line = screen.getByTestId('reader-ink-heavy')
    expect(line.dataset.strokes).toBe('2001')
  })
})

describe('a scanned document', () => {
  it('says it is a scan once, marks the pages with no text, and calls an empty search no text yet', async () => {
    routes[`/api/reader/documents/${DOC}/position`] = {
      position: { page: 1, fraction: 0, pageCount: 3, mode: 'scroll' },
    }
    routes[`/api/reader/documents/${DOC}/pages`] = {
      pages: [
        { page: 1, text: '', state: 'image-only', confidence: 0 },
        { page: 2, text: '', state: 'image-only', confidence: 0 },
        { page: 3, text: '', state: 'image-only', confidence: 0 },
      ],
    }
    routes[`/api/reader/documents/${DOC}/bookmarks`] = { bookmarks: [] }
    routes['/api/reader/highlights'] = { highlights: [] }
    routes[`/api/reader/documents/${DOC}/outline`] = { outline: null }
    routes[`/api/ink/pdf-page/${DOC}-1/strokes`] = { strokes: [] }

    render(<PdfReader documentId={DOC} title="A scanned chapter" />)
    const line = await screen.findByTestId('reader-scan-line')
    expect(line.dataset.textState).toBe('scan')
    expect(screen.getAllByTestId('reader-page-no-text').length).toBeGreaterThan(0)

    // A scan's empty search result is "no text yet", not "no match".
    fireEvent.change(screen.getByTestId('reader-search'), { target: { value: 'chapter' } })
    await waitFor(() =>
      expect(screen.getByTestId('reader-match-count').textContent ?? '').toMatch(
        /no text yet|s5ink\.scan\.noTextYet/,
      ),
    )

    // Dismissed once, and it stays dismissed for this document in this state.
    fireEvent.click(screen.getByTestId('reader-scan-dismiss'))
    await waitFor(() => expect(screen.queryByTestId('reader-scan-line')).toBeNull())
  })
})

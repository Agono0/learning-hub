/**
 * The reader's ink, when the strokes read fails (#5662 census).
 *
 * The strokes read caught its rejection and wrote `[]`, so a page whose ink never came back looked
 * like a page with no ink at all: the pad opened blank and the layer count said zero. The failure is
 * drawn as a failure inside the ink layer now, and a page that really has no ink still draws nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const routes: Record<string, unknown> = {}
let failStrokes = true
const apiGet = vi.fn(async (path: string) => {
  if (failStrokes && String(path).includes('/strokes')) throw new Error('offline')
  return routes[path] ?? {}
})
const apiSend = vi.fn(async () => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string) => apiGet(path),
    apiSend: () => apiSend(),
  }
})

import { PdfReader } from '../../src/ui/PdfReader'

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
  routes['/api/reader/highlights'] = { highlights: [] }
  routes[`/api/reader/documents/${DOC}/outline`] = { outline: null }
}

beforeEach(() => {
  failStrokes = true
  window.localStorage.clear()
  for (const key of Object.keys(routes)) delete routes[key]
})
afterEach(() => cleanup())

describe('the reader ink layer', () => {
  it('says the ink did not load instead of opening a blank pad', async () => {
    textDocument()
    render(<PdfReader documentId={DOC} title="A chapter" />)
    await waitFor(() => expect(screen.getByTestId('reader-page-text')).toBeTruthy())
    fireEvent.click(screen.getByTestId('reader-ink-toggle'))

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toMatch(/couldn't load the page's ink/i)
  })

  it('draws no failure when the strokes read answered', async () => {
    failStrokes = false
    textDocument()
    routes[`/api/ink/pdf-page/${DOC}-1/strokes`] = { strokes: [] }
    routes[`/api/ink/pdf-page/${DOC}-2/strokes`] = { strokes: [] }
    render(<PdfReader documentId={DOC} title="A chapter" />)
    await waitFor(() => expect(screen.getByTestId('reader-page-text')).toBeTruthy())
    fireEvent.click(screen.getByTestId('reader-ink-toggle'))

    await screen.findByTestId('reader-ink-layer')
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})

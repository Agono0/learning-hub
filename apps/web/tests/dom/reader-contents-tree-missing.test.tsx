/**
 * A book answer without its contents tree is not a book (#6662).
 *
 * The reader handed `book.toc` to the contents sheet, which maps it. An answer that arrived without
 * the tree therefore threw inside the sheet and took the whole reader down. The read now treats
 * that answer the way it treats a failed one: it says the source is not a book and offers the way
 * back to the library.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'
import { en as l6 } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { ReaderBook } from '../../src/components/reading/ReaderBook'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** A book payload with everything the reader draws and no `toc`. */
const withoutContents = {
  sourceId: 7,
  book: {
    title: 'Fractions',
    author: null,
    direction: 'ltr',
    detectedDirection: 'ltr',
    directionPreference: 'auto',
    chapters: [{ ordinal: 0, title: 'Fractions', markdown: '# Fractions\n\nOne line of prose.' }],
    words: 12,
    skipped: 0,
  },
  position: null,
  settings: DEFAULT_READER_SETTINGS,
  layout: 'reflow',
  pages: [],
}

describe('a book answer with no contents tree', () => {
  it('says the source is not a book instead of throwing in the contents sheet', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(withoutContents))),
    )
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ReaderBook sourceId={7} />
      </QueryClientProvider>,
    )

    expect(await screen.findByText(l6['l6.reader.notBook']!)).toBeTruthy()
  })
})

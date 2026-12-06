/**
 * Choosing a search hit lands on it and marks it in the reader's own text (18/25 EPB-005). The sheet reports the
 * range; the reader places it among the drawn lines (locateInLines) and wraps it without editing the text (markRun).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'
import { chapterPlainText } from '@learning-hub/core/reading/reader-line'
import { searchBook } from '@learning-hub/core/reading/book-search'
import { ReaderBook } from '../../src/components/reading/ReaderBook'
import { en as en_l6b_reading_panels } from '@learning-hub/core/i18n/catalogs/lanes/l6b-reading-panels'
import { en as en_l11_template_builder } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const markdown =
  '# Fractions\n\nFirst line with nothing.\n- Second line with the marker word inside.'

describe('landing on a search hit', () => {
  it('marks exactly the matched word in the line that holds it', async () => {
    const text = chapterPlainText(markdown)
    const search = searchBook(
      [{ ordinal: 0, title: en_l6b_reading_panels['l6b.tools.columns.one'], text }],
      'marker',
    )
    const payload = {
      sourceId: 7,
      book: {
        title: en_l11_template_builder['template.prop.icon.book'],
        author: null,
        direction: 'ltr',
        detectedDirection: 'ltr',
        directionPreference: 'auto',
        chapters: [{ ordinal: 0, title: en_l6b_reading_panels['l6b.tools.columns.one'], markdown }],
        toc: [],
        words: 12,
        skipped: 0,
      },
      position: null,
      settings: DEFAULT_READER_SETTINGS,
      layout: 'reflow',
      pages: [],
    }
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          Response.json(
            String(url).includes('/search') ? search : String(url).includes('/book') ? payload : {},
          ),
        ),
      ),
    )
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ReaderBook sourceId={7} />
      </QueryClientProvider>,
    )
    await waitFor(() => expect(document.querySelector('article')).toBeTruthy())
    expect(document.querySelector('[data-book-search-hit]')).toBeNull()

    const open = document
      .querySelector('button svg.lucide-search')
      ?.closest('button') as HTMLElement
    fireEvent.click(open)
    fireEvent.change(document.querySelector('[data-book-search-input]') as HTMLElement, {
      target: { value: 'marker' },
    })
    await waitFor(() => expect(document.querySelector('[data-book-search-count]')).toBeTruthy())
    const hit = document.querySelector('mark')?.closest('button') as HTMLElement
    fireEvent.click(hit)

    await waitFor(() => expect(document.querySelector('[data-book-search-hit]')).toBeTruthy())
    const marked = document.querySelector('[data-book-search-hit]') as HTMLElement
    expect(marked.textContent).toBe('marker')
    expect(marked.closest('p')?.textContent).toBe('Second line with the marker word inside.')
  })
})

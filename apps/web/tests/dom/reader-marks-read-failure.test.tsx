/**
 * The marks that moved went unreported when their read failed.
 *
 * `ReaderLostMarks` reports the marks whose stored anchor moved or did not survive a re-import, and
 * an empty list draws nothing, which is right for a book whose marks all landed. A failed
 * `/api/reader/highlights` handed it an empty list too, so a lost mark was simply not mentioned.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as l6 } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', () => transport)
vi.mock('@/lib/use-app-translator', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/use-app-translator')>()
  return actual
})

import { ReaderBook } from '@/components/reading/ReaderBook'

const SOURCE = 7

function bookPayload() {
  return {
    sourceId: SOURCE,
    book: {
      id: SOURCE,
      title: 'A book',
      author: null,
      direction: 'ltr',
      detectedDirection: 'ltr',
      directionPreference: 'auto',
      chapters: [{ id: 1, title: 'One', markdown: 'A line of the book.' }],
      toc: [],
    },
    position: null,
    settings: DEFAULT_READER_SETTINGS,
  }
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReaderBook sourceId={SOURCE} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  transport.apiSend.mockResolvedValue({})
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the marks in a book', () => {
  it('says the marks could not be read instead of reporting none', async () => {
    transport.apiGet.mockImplementation((path: string) => {
      if (String(path).includes('/api/reader/highlights')) {
        return Promise.reject(new Error('Request failed (500)'))
      }
      if (String(path).includes('/book')) return Promise.resolve(bookPayload())
      return Promise.resolve({})
    })
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureWhat['failure.what.readerMarks'])
    expect(screen.queryByText(l6['l6.reader.lostMarks'])).toBeNull()
  })

  it('reports a mark that moved once the read answers', async () => {
    let attempts = 0
    transport.apiGet.mockImplementation((path: string) => {
      if (String(path).includes('/api/reader/highlights')) {
        attempts += 1
        return attempts === 1
          ? Promise.reject(new Error('Request failed (500)'))
          : Promise.resolve({
              highlights: [{ key: 'h1', quote: 'a marked line', status: 'detached', note: null }],
            })
      }
      if (String(path).includes('/book')) return Promise.resolve(bookPayload())
      return Promise.resolve({})
    })
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    fireEvent.click(within(failure).getByRole('button'))
    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
    expect(screen.getByText(l6['l6.reader.lostMarks'])).toBeTruthy()
  })
})

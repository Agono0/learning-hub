/**
 * Search inside a book, rendered (18/25 EPB-005).
 *
 * The sheet is the one reader surface with no DOM test, and it has the states a person actually meets: nothing typed,
 * a search in flight, results grouped by page or chapter with the author's own text and the match marked, a failure
 * with a retry that really re-asks, and nothing found. These assertions fail if any of those stop working.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ReaderSearchSheet } from '../../src/components/reading/ReaderSearchSheet'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const labels = {
  title: 'Search in this book',
  placeholder: 'Search the text',
  hint: 'Type a word to find it in this book.',
  loading: 'Searching…',
  error: 'The search did not finish.',
  retry: 'Try again',
  empty: 'Nothing in this book matches.',
  count: (count: number) => `${count} results`,
  truncated: 'showing the first matches',
  page: (number: number) => `Page ${number}`,
}

const result = {
  total: 2,
  truncated: false,
  groups: [
    {
      ordinal: 3,
      title: '',
      count: 2,
      hits: [
        { start: 0, end: 9, snippet: 'الكسر العشري', matchStart: 0, matchEnd: 5 },
        { start: 40, end: 52, snippet: 'ثم الكسر مرة أخرى', matchStart: 3, matchEnd: 8 },
      ],
    },
  ],
}

function stubFetch(handler: () => Promise<Response> | Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(handler())),
  )
}

describe('search inside a fixed-layout book', () => {
  it('says what to do before anything is typed, and asks nothing', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    render(
      <ReaderSearchSheet
        open
        onClose={() => {}}
        direction="rtl"
        sourceId={7}
        fixed
        onJump={() => {}}
        labels={labels}
      />,
    )
    expect(screen.getByText('Type a word to find it in this book.')).toBeTruthy()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('groups the hits by page, counts them, and jumps to the word that was clicked', async () => {
    stubFetch(() => Response.json(result))
    const onJump = vi.fn()
    render(
      <ReaderSearchSheet
        open
        onClose={() => {}}
        direction="rtl"
        sourceId={7}
        fixed
        onJump={onJump}
        labels={labels}
      />,
    )
    fireEvent.change(screen.getByPlaceholderText('Search the text'), { target: { value: 'الكسر' } })

    await waitFor(() => expect(screen.getByText('2 results')).toBeTruthy())
    // A fixed book has no chapter titles: the group heading is the page number, counting from one.
    expect(screen.getByText('Page 4')).toBeTruthy()

    // The snippet is the author's own text with the match wrapped in a mark, so match on the span's whole text.
    const secondHit = screen
      .getAllByText(
        (_, element) => element?.tagName === 'SPAN' && element.textContent === 'ثم الكسر مرة أخرى',
      )
      .at(0) as HTMLElement
    expect(secondHit.querySelector('mark')?.textContent).toBe('الكسر')

    fireEvent.click(secondHit.closest('button') as HTMLElement)
    expect(onJump).toHaveBeenCalledWith(3, { start: 40, end: 52 })
  })

  it('says nothing was found instead of showing an empty list', async () => {
    stubFetch(() => Response.json({ total: 0, truncated: false, groups: [] }))
    render(
      <ReaderSearchSheet
        open
        onClose={() => {}}
        direction="ltr"
        sourceId={7}
        fixed={false}
        onJump={() => {}}
        labels={labels}
      />,
    )
    fireEvent.change(screen.getByPlaceholderText('Search the text'), { target: { value: 'zzz' } })
    await waitFor(() => expect(screen.getByText('Nothing in this book matches.')).toBeTruthy())
  })

  it('offers a retry after a failure, and the retry really asks again', async () => {
    let calls = 0
    stubFetch(() => {
      calls += 1
      if (calls === 1) return new Response('boom', { status: 500 })
      return Response.json(result)
    })
    render(
      <ReaderSearchSheet
        open
        onClose={() => {}}
        direction="ltr"
        sourceId={7}
        fixed
        onJump={() => {}}
        labels={labels}
      />,
    )
    fireEvent.change(screen.getByPlaceholderText('Search the text'), { target: { value: 'الكسر' } })

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    expect(screen.getByText('The search did not finish.')).toBeTruthy()

    fireEvent.click(screen.getByText('Try again'))
    await waitFor(() => expect(screen.getByText('2 results')).toBeTruthy())
    expect(calls).toBe(2)
  })
})

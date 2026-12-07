/**
 * A discussion search that failed is not a search that found nothing (#2995).
 *
 * `SearchBox` caught the rejection and wrote `[]`, the same value a successful search with no hits
 * leaves, so a rejected request drew "no results" for a query that never ran. The guard keeps the
 * two apart: the failure is drawn as a failure with a retry, and the no-results sentence is kept
 * for a search that answered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'

import { SearchBox } from '../../app/courses/lesson/LessonDiscussion'

// The box only reaches for the translator's `t`, so the stub answers every key with itself.
const t = { t: (key: string) => key } as never

let fail = false

beforeEach(() => {
  fail = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (fail) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ hits: [], mode: 'fts5' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function search(term = 'limits') {
  render(<SearchBox t={t} courseId={1} />)
  const field = screen.getByLabelText('lmsd.search.label')
  fireEvent.change(field, { target: { value: term } })
  const form = field.closest('form')
  if (!form) throw new Error('the search field is not inside its form')
  fireEvent.submit(form)
}

describe('LessonDiscussion search', () => {
  it('says the search failed instead of saying it found nothing', async () => {
    fail = true
    search()
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText('lmsd.search.empty')).toBeNull()
  })

  it('keeps the no-results sentence for a search that answered', async () => {
    search()
    await screen.findByText('lmsd.search.empty')
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('runs that search again when the retry is pressed', async () => {
    fail = true
    search()
    await screen.findByTestId('localized-load-failure')
    const before = (globalThis.fetch as unknown as { mock: { calls: unknown[] } }).mock.calls.length
    fail = false
    fireEvent.click(within(screen.getByTestId('localized-load-failure')).getByRole('button'))
    await screen.findByText('lmsd.search.empty')
    expect((globalThis.fetch as unknown as { mock: { calls: unknown[] } }).mock.calls.length).toBe(
      before + 1,
    )
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})

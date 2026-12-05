/**
 * The reader's own view of stored rows (18/30 PRG-001, PRG-007).
 *
 * These are the two mappings the reading surfaces rely on: a stored source becomes a library row,
 * and a quoted passage becomes a place on the annotation strip. Both are tested here because a
 * wrong answer is invisible on screen — a strip with a mark in the wrong place looks exactly like a
 * strip with a mark in the right one.
 */
import { describe, expect, it } from 'vitest'
import { libraryRowFromSource, markForQuote, marksForQuotes } from '../src/reading/library-view'
import { progressView, markRow, sortRows } from '../src/reading/library-progress'

describe('libraryRowFromSource', () => {
  it('carries the stored percent, status and last read time through unchanged', () => {
    const row = libraryRowFromSource({
      id: 7,
      title: 'The Clockwork Garden',
      position: 42,
      status: 'reading',
      lastReadAt: '2026-11-30T09:00:00.000Z',
    })
    expect(row).toEqual({
      id: '7',
      title: 'The Clockwork Garden',
      percent: 42,
      status: 'reading',
      lastOpenedAt: '2026-11-30T09:00:00.000Z',
    })
    // The percent the row carries is the percent the bar shows: no second rounding.
    expect(progressView(row).percent).toBe(42)
    expect(progressView(row).label).toBe('42%')
  })

  it('reads a source that was never opened as no time at all, not as the epoch', () => {
    const row = libraryRowFromSource({ id: 8, title: 'Unopened', position: 0, status: 'queued' })
    expect(row.lastOpenedAt).toBeNull()
    expect(progressView(row).finished).toBe(false)
  })

  it('a source marked finished by the panel reads as finished with the same fields', () => {
    const row = markRow(
      libraryRowFromSource({ id: 9, title: 'Done', position: 40, status: 'reading' }),
      'finished',
    )
    expect(row.status).toBe('done')
    expect(row.percent).toBe(100)
    expect(progressView(row).finished).toBe(true)
  })

  it('sorting by progress uses the same percent the bars show', () => {
    const rows = [
      libraryRowFromSource({ id: 1, title: 'A', position: 10, status: 'reading' }),
      libraryRowFromSource({ id: 2, title: 'B', position: 90, status: 'reading' }),
    ]
    expect(sortRows(rows, 'progress').map((row) => row.id)).toEqual(['2', '1'])
  })
})

describe('markForQuote', () => {
  const chapters = ['First chapter text.', 'Second chapter, where the quote lives.', 'Third.']

  it('places a quote inside the chapter that holds it, between that chapter and the next', () => {
    const mark = markForQuote('where the quote lives', chapters)
    expect(mark).not.toBeNull()
    expect(mark?.kind).toBe('highlight')
    expect(mark?.at).toBeGreaterThan(1 / 3)
    expect(mark?.at).toBeLessThan(2 / 3)
  })

  it('places a quote in the first chapter at the start of the document', () => {
    const mark = markForQuote('First chapter', chapters)
    expect(mark?.at).toBe(0)
  })

  it('returns nothing for a quote no chapter contains, rather than guessing a place', () => {
    expect(markForQuote('a passage that was edited out', chapters)).toBeNull()
    expect(markForQuote('   ', chapters)).toBeNull()
    expect(markForQuote('anything', [])).toBeNull()
  })

  it('a quote at the very end lands at or before the end of the strip', () => {
    const mark = markForQuote('Third.', chapters)
    expect(mark?.at).toBeGreaterThanOrEqual(2 / 3)
    expect(mark?.at).toBeLessThanOrEqual(1)
  })
})

describe('marksForQuotes', () => {
  it('keeps the quotes it can place, drops the ones it cannot, and orders them', () => {
    const chapters = ['alpha', 'beta', 'gamma']
    const marks = marksForQuotes(['gamma', 'not in the book', 'alpha'], chapters)
    expect(marks).toHaveLength(2)
    expect(marks[0]!.at).toBeLessThan(marks[1]!.at)
    expect(marks[1]!.at).toBeGreaterThanOrEqual(2 / 3)
  })

  it('no quotes and no chapters are both an empty strip, not an error', () => {
    expect(marksForQuotes([], ['alpha'])).toEqual([])
    expect(marksForQuotes(['alpha'], [])).toEqual([])
  })
})

import { describe, expect, it } from 'vitest'
import { buildBook } from '../src/reading/reader-book'
import {
  clampStop,
  isAtStart,
  latestPosition,
  makePosition,
  positionSummary,
} from '../src/reading/reader-position'

const book = buildBook({
  title: 'كتاب',
  chapters: [
    { id: 'a', title: 'الأول', content: 'aaaa' },
    { id: 'b', title: 'الثاني', content: 'bbbb' },
  ],
})

const at = (iso: string) => new Date(iso)

describe('clampStop', () => {
  it('pulls an ordinal past the end back to the last chapter', () => {
    expect(clampStop(book, { ordinal: 9, charOffset: 2 })).toEqual({ ordinal: 1, charOffset: 2 })
  })

  it('pulls an offset past the chapter end back to the chapter end', () => {
    expect(clampStop(book, { ordinal: 0, charOffset: 999 })).toEqual({ ordinal: 0, charOffset: 4 })
  })

  it('survives a negative or non-numeric stop', () => {
    expect(clampStop(book, { ordinal: -3, charOffset: -1 })).toEqual({ ordinal: 0, charOffset: 0 })
    expect(clampStop(book, { ordinal: Number.NaN, charOffset: Number.NaN })).toEqual({
      ordinal: 0,
      charOffset: 0,
    })
  })

  it('returns the start for a book with no chapters', () => {
    const empty = buildBook({ title: 'E', chapters: [] })
    expect(clampStop(empty, { ordinal: 3, charOffset: 3 })).toEqual({ ordinal: 0, charOffset: 0 })
  })
})

describe('makePosition', () => {
  it('states the position in the book terms the reader stores', () => {
    const pos = makePosition(
      book,
      { ordinal: 1, charOffset: 2 },
      'phone',
      at('2026-12-02T02:00:00Z'),
    )
    expect(pos).toEqual({
      ordinal: 1,
      charOffset: 2,
      percent: 75,
      device: 'phone',
      updatedAt: '2026-12-02T02:00:00.000Z',
    })
  })

  it('clamps before it stores', () => {
    const pos = makePosition(book, { ordinal: 5, charOffset: 5 }, null)
    expect(pos.ordinal).toBe(1)
    expect(pos.charOffset).toBe(4)
    expect(pos.percent).toBe(100)
  })
})

describe('latestPosition', () => {
  const older = makePosition(
    book,
    { ordinal: 0, charOffset: 0 },
    'phone',
    at('2026-12-02T02:00:00Z'),
  )
  const newer = makePosition(
    book,
    { ordinal: 1, charOffset: 1 },
    'laptop',
    at('2026-12-02T03:00:00Z'),
  )

  it('takes the later write, whichever device it came from', () => {
    expect(latestPosition(older, newer)?.device).toBe('laptop')
    expect(latestPosition(newer, older)?.device).toBe('laptop')
  })

  it('takes whichever exists when only one device has read the book', () => {
    expect(latestPosition(null, newer)?.device).toBe('laptop')
    expect(latestPosition(older, null)?.device).toBe('phone')
    expect(latestPosition(null, null)).toBeNull()
  })

  it('prefers the further position when the clocks agree', () => {
    const sameTime = { ...older, updatedAt: newer.updatedAt }
    expect(latestPosition(sameTime, newer)?.device).toBe('laptop')
  })
})

describe('presentation', () => {
  it('knows the start of a book', () => {
    expect(isAtStart(null)).toBe(true)
    expect(isAtStart(makePosition(book, { ordinal: 0, charOffset: 0 }, null))).toBe(true)
    expect(isAtStart(makePosition(book, { ordinal: 0, charOffset: 3 }, null))).toBe(false)
  })

  it('summarises where the reader is', () => {
    const pos = makePosition(book, { ordinal: 1, charOffset: 2 }, null)
    expect(positionSummary(book, pos)).toBe('الثاني · 75%')
  })
})

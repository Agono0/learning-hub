import { describe, expect, it } from 'vitest'
import {
  EMPTY_PIN_BOOK,
  PIN_NUDGE_COARSE_PT,
  PIN_NUDGE_PT,
  bookFromPins,
  createPin,
  movePin,
  nextPinNumber,
  nudgePin,
  pinList,
  pinsForExport,
  removePin,
  visiblePins,
  type PageBox,
  type PinBook,
} from '../src/reading/pins'

const box: PageBox = { widthPt: 612, heightPt: 792 }

function make(book: PinBook, id: string, x: number, y: number, page = 1, layer = 'marks'): PinBook {
  const result = createPin(
    book,
    { id, page, x, y, layerId: layer, createdAt: '2026-12-05T10:00:00.000Z' },
    box,
  )
  if (!result.ok) throw new Error(result.reason)
  return result.book
}

function regionBook(x: number, y: number): PinBook {
  const result = createPin(
    EMPTY_PIN_BOOK,
    {
      id: 'r',
      page: 2,
      x,
      y,
      region: { width: 200, height: 100 },
      layerId: 'marks',
      createdAt: '2026-12-05T10:00:00.000Z',
    },
    box,
  )
  if (!result.ok) throw new Error(result.reason)
  return result.book
}

describe('comment pins', () => {
  it('numbers pins from one and keeps the number when the list is reordered', () => {
    let book = make(EMPTY_PIN_BOOK, 'a', 100, 500)
    book = make(book, 'b', 100, 100)
    expect(book.pins.map((pin) => pin.number)).toEqual([1, 2])
    expect(pinList(book).map((pin) => pin.id)).toEqual(['b', 'a'])
    expect(pinList(book).map((pin) => pin.number)).toEqual([2, 1])
  })

  it('does not give a deleted pin number to the next pin', () => {
    let book = make(EMPTY_PIN_BOOK, 'a', 10, 10)
    book = make(book, 'b', 20, 20)
    book = removePin(book, 'b')
    expect(nextPinNumber(book)).toBe(3)
    book = make(book, 'c', 30, 30)
    expect(book.pins.map((pin) => pin.number)).toEqual([1, 3])
  })

  it('rebuilds the high-water mark from stored pins', () => {
    let book = make(EMPTY_PIN_BOOK, 'a', 10, 10)
    book = make(book, 'b', 20, 20)
    book = removePin(book, 'b')
    expect(bookFromPins(book.pins).highWater).toBe(1)
    expect(book.highWater).toBe(2)
  })

  it('keeps a moved pin inside the page and keeps its number', () => {
    let book = make(EMPTY_PIN_BOOK, 'a', 600, 780)
    book = movePin(book, 'a', 40, 40, box)
    expect(book.pins[0]).toMatchObject({ x: 612, y: 792, number: 1 })
  })

  it('keeps a region whole on the page', () => {
    const moved = movePin(regionBook(100, 100), 'r', 600, 900, box)
    expect(moved.pins[0]).toMatchObject({ x: 412, y: 692 })
  })

  it('refuses a region that does not fit the page', () => {
    const created = createPin(
      EMPTY_PIN_BOOK,
      {
        id: 'r',
        page: 1,
        x: 500,
        y: 100,
        region: { width: 200, height: 100 },
        layerId: 'marks',
        createdAt: '2026-12-05T10:00:00.000Z',
      },
      box,
    )
    expect(created).toEqual({ ok: false, reason: 'region-outside-box' })
  })

  it('refuses a point off the page', () => {
    const created = createPin(
      EMPTY_PIN_BOOK,
      { id: 'p', page: 1, x: -1, y: 10, layerId: 'marks', createdAt: '2026-12-05T10:00:00.000Z' },
      box,
    )
    expect(created).toEqual({ ok: false, reason: 'page-outside-box' })
  })

  it('nudges by the arrow step and by the coarse step', () => {
    const book = make(EMPTY_PIN_BOOK, 'a', 100, 100)
    const fine = nudgePin(book, 'a', 'right', box)
    expect(fine.pins[0].x).toBe(100 + PIN_NUDGE_PT)
    const coarse = nudgePin(fine, 'a', 'down', box, { coarse: true })
    expect(coarse.pins[0].y).toBe(100 + PIN_NUDGE_COARSE_PT)
  })

  it('hides the pins of a hidden layer, and leaves them out of the export', () => {
    let book = make(EMPTY_PIN_BOOK, 'a', 10, 10, 1, 'marks')
    book = make(book, 'b', 20, 20, 1, 'scratch')
    expect(visiblePins(book, ['scratch']).map((pin) => pin.id)).toEqual(['a'])
    expect(pinsForExport(book, ['scratch'])).toEqual([{ number: 1, page: 1, kind: 'point' }])
  })

  it('exports a region as a region, in reading order', () => {
    const book = make(regionBook(10, 10), 'p', 300, 20, 2)
    expect(pinsForExport(book, [])).toEqual([
      { number: 1, page: 2, kind: 'region' },
      { number: 2, page: 2, kind: 'point' },
    ])
  })
})

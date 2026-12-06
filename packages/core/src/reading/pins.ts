/**
 * Numbered comment pins on a page (spec 18/36 CMT-002).
 *
 * A pin marks a point, or a region when the comment is about an area rather than a place. Each pin
 * carries a number that is assigned once, at creation, and kept for the pin's whole life: moving a
 * pin does not renumber it, and deleting one does not give its number to the next. That is why the
 * pins live in a book with a high-water mark rather than in a bare list - a list can only tell you
 * the highest number still in it, and the pin a reader deleted and quoted as "pin 4" would be
 * handed to the next comment they write.
 *
 * The list is ordered by page and then by position, so a reader can follow the document, while the
 * numbers stay the ones the comments were written with.
 *
 * A pin lives on a layer. Hiding that layer hides its pins, and an export leaves them out too,
 * because an export of a hidden layer would show marks the reader chose not to see.
 */

export interface PinRegion {
  width: number
  height: number
}

export interface Pin {
  id: string
  page: number
  /** Assigned at creation from the book's high-water mark. Never reused, never renumbered. */
  number: number
  /** Top-left corner in page points. */
  x: number
  y: number
  /** Set for an area comment; null for a point. */
  region: PinRegion | null
  layerId: string
  /** The comment this pin marks, when it has been written; a pin can exist before its note does. */
  annotationId: string | null
  createdAt: string
}

/** The pins of one document, with the highest number ever handed out. */
export interface PinBook {
  pins: Pin[]
  highWater: number
}

export const EMPTY_PIN_BOOK: PinBook = { pins: [], highWater: 0 }

/** Rebuild a book from stored pins. The high-water mark is the highest number the stored pins hold. */
export function bookFromPins(pins: readonly Pin[]): PinBook {
  let highWater = 0
  for (const pin of pins) if (pin.number > highWater) highWater = pin.number
  return { pins: [...pins], highWater }
}

/** The page's size in points, which is what a pin's coordinates are clamped to. */
export interface PageBox {
  widthPt: number
  heightPt: number
}

/** One arrow-key press moves a pin by this much; the coarse step is a held modifier. */
export const PIN_NUDGE_PT = 4
export const PIN_NUDGE_COARSE_PT = 16

export type PinRefusal = 'page-outside-box' | 'region-outside-box' | 'empty-id'

export function nextPinNumber(book: PinBook): number {
  return book.highWater + 1
}

function insideBox(x: number, y: number, region: PinRegion | null, box: PageBox): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false
  if (x < 0 || y < 0 || x > box.widthPt || y > box.heightPt) return false
  if (!region) return true
  if (!Number.isFinite(region.width) || !Number.isFinite(region.height)) return false
  if (region.width <= 0 || region.height <= 0) return false
  return x + region.width <= box.widthPt && y + region.height <= box.heightPt
}

export type CreatePinResult =
  { ok: true; book: PinBook; pin: Pin } | { ok: false; reason: PinRefusal }

export function createPin(
  book: PinBook,
  input: {
    id: string
    page: number
    x: number
    y: number
    region?: PinRegion | null
    layerId: string
    annotationId?: string | null
    createdAt: string
  },
  box: PageBox,
): CreatePinResult {
  if (!input.id) return { ok: false, reason: 'empty-id' }
  const region = input.region ?? null
  if (!insideBox(input.x, input.y, region, box)) {
    return { ok: false, reason: region ? 'region-outside-box' : 'page-outside-box' }
  }
  const pin: Pin = {
    id: input.id,
    page: input.page,
    number: nextPinNumber(book),
    x: input.x,
    y: input.y,
    region,
    layerId: input.layerId,
    annotationId: input.annotationId ?? null,
    createdAt: input.createdAt,
  }
  return { ok: true, book: { pins: [...book.pins, pin], highWater: pin.number }, pin }
}

/** Remove a pin. The high-water mark stays where it was, so the number is not handed on. */
export function removePin(book: PinBook, id: string): PinBook {
  return { ...book, pins: book.pins.filter((pin) => pin.id !== id) }
}

/** Where a pin may sit after a move: the point stays on the page and a region stays whole on it. */
function clamp(
  x: number,
  y: number,
  region: PinRegion | null,
  box: PageBox,
): { x: number; y: number } {
  const maxX = region ? box.widthPt - region.width : box.widthPt
  const maxY = region ? box.heightPt - region.height : box.heightPt
  return {
    x: Math.min(Math.max(x, 0), Math.max(maxX, 0)),
    y: Math.min(Math.max(y, 0), Math.max(maxY, 0)),
  }
}

/**
 * Move one pin by a delta in points, clamped to the page. The number is untouched, and so is every
 * other pin, so a caller can apply a drag without rebuilding the book.
 */
export function movePin(book: PinBook, id: string, dx: number, dy: number, box: PageBox): PinBook {
  return {
    ...book,
    pins: book.pins.map((pin) => {
      if (pin.id !== id) return pin
      const { x, y } = clamp(pin.x + dx, pin.y + dy, pin.region, box)
      return { ...pin, x, y }
    }),
  }
}

export type NudgeDirection = 'left' | 'right' | 'up' | 'down'

const NUDGE_VECTORS: Record<NudgeDirection, { dx: number; dy: number }> = {
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
}

/** One arrow-key press. Coarse is the held-modifier step, and both clamp at the page edge. */
export function nudgePin(
  book: PinBook,
  id: string,
  direction: NudgeDirection,
  box: PageBox,
  opts: { coarse?: boolean } = {},
): PinBook {
  const step = opts.coarse ? PIN_NUDGE_COARSE_PT : PIN_NUDGE_PT
  const vector = NUDGE_VECTORS[direction]
  return movePin(book, id, vector.dx * step, vector.dy * step, box)
}

/** Reading order: page, then down the page, then across it. A tie keeps the creation order. */
export function pinList(book: PinBook): Pin[] {
  return [...book.pins].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page
    if (a.y !== b.y) return a.y - b.y
    if (a.x !== b.x) return a.x - b.x
    return a.number - b.number
  })
}

/** The pins a reader can see: every pin not on a hidden layer. */
export function visiblePins(book: PinBook, hiddenLayers: readonly string[]): Pin[] {
  const hidden = new Set(hiddenLayers)
  return book.pins.filter((pin) => !hidden.has(pin.layerId))
}

export interface ExportedPin {
  number: number
  page: number
  kind: 'point' | 'region'
}

/**
 * What an export draws: the visible pins in reading order, each with the number it was created
 * with. A hidden layer contributes nothing, which is the same rule the page follows.
 */
export function pinsForExport(book: PinBook, hiddenLayers: readonly string[]): ExportedPin[] {
  return pinList({ pins: visiblePins(book, hiddenLayers), highWater: book.highWater }).map(
    (pin) => ({
      number: pin.number,
      page: pin.page,
      kind: pin.region ? 'region' : 'point',
    }),
  )
}

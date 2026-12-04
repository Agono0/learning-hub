/**
 * The stored text layer of a page, native or recognized (spec 18/15 TLR-003).
 *
 * A page's text is kept with word boxes in page coordinates, so a search hit and a highlight can
 * point at a rectangle and survive a rotation (rule 2). The kind is carried with the layer rather
 * than with the document, because a scanned page whose text was recognized sits in the same file as
 * a page that had text all along (rule 3).
 *
 * The rows themselves live in `page_text_layers` (TLR-003 data), which does not exist yet: this
 * module is the shape and the rules over it, with no storage. Boxes are in unrotated page space, so
 * nothing here is mirrored for a right-to-left page: the flag is on the layer, the coordinates stay
 * page coordinates.
 */

export type LayerKind = 'native' | 'recognized'

/** A word's rectangle in unrotated page coordinates, plus where it sits in reading order. */
export interface WordBox {
  text: string
  x0: number
  y0: number
  x1: number
  y1: number
  /** Zero based line index, in reading order. */
  line: number
  /** Zero based word index within its line. */
  word: number
}

export interface PageTextLayer {
  pageId: string
  kind: LayerKind
  /** The page's text in reading order, as it is shown and searched. */
  text: string
  boxes: WordBox[]
  /** TLR-003 rule 7: the number a re-run increments; the previous layer is kept under the older one. */
  revision: number
  /** Set when the page changed under the layer (TLR-008); null while the layer matches the page. */
  staleAtMs: number | null
  /** The recognition model that produced a recognized layer; null on a native one. */
  modelVersion: string | null
  /** Mean word confidence of the page, 0..1; null on a native layer, which was never recognized. */
  confidence: number | null
  /** True for a right-to-left page: reading order is visual right to left, the boxes are not mirrored. */
  rtl: boolean
}

export type PageRotation = 0 | 90 | 180 | 270

export interface PageSize {
  width: number
  height: number
}

/**
 * Rule 2: map a box measured on a rotated display back to unrotated page space. `rotation` is the
 * clockwise rotation the page is displayed at, and `size` is the page's own width and height, so the
 * result is the box the recognizer wrote and a rotation never invalidates it.
 */
export function boxToPageSpace(
  box: { x0: number; y0: number; x1: number; y1: number },
  rotation: PageRotation,
  size: PageSize,
): { x0: number; y0: number; x1: number; y1: number } {
  const point = (x: number, y: number): [number, number] => {
    switch (rotation) {
      case 90:
        return [y, size.height - x]
      case 180:
        return [size.width - x, size.height - y]
      case 270:
        return [size.width - y, x]
      default:
        return [x, y]
    }
  }
  const [ax, ay] = point(box.x0, box.y0)
  const [bx, by] = point(box.x1, box.y1)
  return {
    x0: Math.min(ax, bx),
    y0: Math.min(ay, by),
    x1: Math.max(ax, bx),
    y1: Math.max(ay, by),
  }
}

/** Rule 2: the whole layer in page space, for a layer whose boxes were reported on a rotated page. */
export function layerToPageSpace(
  layer: PageTextLayer,
  rotation: PageRotation,
  size: PageSize,
): PageTextLayer {
  if (rotation === 0) return layer
  return {
    ...layer,
    boxes: layer.boxes.map((b) => ({ ...b, ...boxToPageSpace(b, rotation, size) })),
  }
}

/** Rule 3: the label every surface uses, so a recognized page never reads as the publisher's text. */
export function kindLabelKey(kind: LayerKind): 'read.ocr.kind.native' | 'read.ocr.kind.recognized' {
  return kind === 'recognized' ? 'read.ocr.kind.recognized' : 'read.ocr.kind.native'
}

/** Rule 4: a recognized page is searched and highlighted exactly like a native one. */
export function isSearchable(layer: PageTextLayer): boolean {
  return layer.boxes.length > 0 && layer.text.trim().length > 0
}

/** Rule 6: the layer goes with its page. */
export function dropLayerForPage(
  layers: readonly PageTextLayer[],
  pageId: string,
): PageTextLayer[] {
  return layers.filter((l) => l.pageId !== pageId)
}

/**
 * Rule 6: a reorder keeps every layer exactly as it is. The boxes are page coordinates, so moving a
 * page moves its layer with it and nothing has to be rewritten.
 */
export function keepOnReorder(layers: readonly PageTextLayer[], _pageId: string): PageTextLayer[] {
  return [...layers]
}

/**
 * Rule 7: a re-run replaces the layer for the pages it covered and keeps the previous one as an
 * older revision, so the text a highlight was anchored in can still be read.
 */
export function replaceWithRevision(
  layers: readonly PageTextLayer[],
  next: PageTextLayer,
): PageTextLayer[] {
  const previous = layers.filter((l) => l.pageId === next.pageId)
  const latest = previous.reduce<number>((top, l) => Math.max(top, l.revision), 0)
  const kept = layers.filter((l) => l.pageId !== next.pageId)
  return [...kept, ...previous, { ...next, revision: latest + 1, staleAtMs: null }]
}

/** The revisions of one page, newest first. */
export function layerRevisions(layers: readonly PageTextLayer[], pageId: string): PageTextLayer[] {
  return layers.filter((l) => l.pageId === pageId).sort((a, b) => b.revision - a.revision)
}

/** Rule 5: what a layer costs, counted in the units the store keeps. A page image is never among them. */
export function layerFootprint(layer: PageTextLayer): {
  lines: number
  words: number
  boxes: number
} {
  const lines = layer.boxes.reduce((top, b) => Math.max(top, b.line + 1), 0)
  return { lines, words: layer.boxes.length, boxes: layer.boxes.length }
}

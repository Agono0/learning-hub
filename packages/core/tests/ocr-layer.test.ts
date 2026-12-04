import { describe, expect, it } from 'vitest'
import {
  boxToPageSpace,
  dropLayerForPage,
  isSearchable,
  keepOnReorder,
  kindLabelKey,
  layerFootprint,
  layerRevisions,
  layerToPageSpace,
  replaceWithRevision,
  type PageTextLayer,
} from '../src/ocr/layer'

const size = { width: 600, height: 800 }

function layer(over: Partial<PageTextLayer> = {}): PageTextLayer {
  return {
    pageId: 'p1',
    kind: 'recognized',
    text: 'hello world',
    boxes: [
      { text: 'hello', x0: 10, y0: 20, x1: 50, y1: 32, line: 0, word: 0 },
      { text: 'world', x0: 60, y0: 20, x1: 100, y1: 32, line: 0, word: 1 },
      { text: 'again', x0: 10, y0: 40, x1: 60, y1: 52, line: 1, word: 0 },
    ],
    revision: 0,
    staleAtMs: null,
    modelVersion: 'model-1',
    confidence: 0.9,
    rtl: false,
    ...over,
  }
}

describe('TLR-003 the stored text layer', () => {
  it('rule 2: a box on a rotated page maps back to unrotated page space', () => {
    const box = { x0: 10, y0: 20, x1: 30, y1: 40 }
    expect(boxToPageSpace(box, 0, size)).toEqual(box)
    expect(boxToPageSpace(box, 90, size)).toEqual({ x0: 20, y0: 770, x1: 40, y1: 790 })
    expect(boxToPageSpace(box, 180, size)).toEqual({ x0: 570, y0: 760, x1: 590, y1: 780 })
    expect(boxToPageSpace(box, 270, size)).toEqual({ x0: 560, y0: 10, x1: 580, y1: 30 })
  })

  it('rule 2: a box that fits inside the page stays inside it at every rotation', () => {
    const box = { x0: 100, y0: 200, x1: 300, y1: 500 }
    for (const rotation of [0, 90, 180, 270] as const) {
      const mapped = boxToPageSpace(box, rotation, size)
      expect(mapped.x0).toBeGreaterThanOrEqual(0)
      expect(mapped.y0).toBeGreaterThanOrEqual(0)
      expect(mapped.x1).toBeLessThanOrEqual(size.width)
      expect(mapped.y1).toBeLessThanOrEqual(size.height)
    }
  })

  it('rule 2: an unrotated layer is returned as it is', () => {
    const source = layer()
    expect(layerToPageSpace(source, 0, size)).toBe(source)
    const rotated = layerToPageSpace(source, 90, size)
    expect(rotated.boxes[0]).not.toEqual(source.boxes[0])
    expect(rotated.text).toBe(source.text)
  })

  it('rule 3: the kind travels with the layer and has its own label', () => {
    expect(kindLabelKey('native')).toBe('read.ocr.kind.native')
    expect(kindLabelKey('recognized')).toBe('read.ocr.kind.recognized')
  })

  it('rule 4: a page with text and boxes is searchable, whatever produced it', () => {
    expect(isSearchable(layer({ kind: 'recognized' }))).toBe(true)
    expect(isSearchable(layer({ kind: 'native' }))).toBe(true)
    expect(isSearchable(layer({ text: '   ' }))).toBe(false)
    expect(isSearchable(layer({ boxes: [] }))).toBe(false)
  })

  it('rule 6: the layer goes with its page and survives a reorder', () => {
    const layers = [layer({ pageId: 'p1' }), layer({ pageId: 'p2' })]
    expect(dropLayerForPage(layers, 'p1').map((l) => l.pageId)).toEqual(['p2'])
    const reordered = keepOnReorder(layers, 'p1')
    expect(reordered).toEqual(layers)
    expect(reordered).not.toBe(layers)
  })

  it('rule 7: a re-run replaces the page layer and keeps the previous one as a revision', () => {
    const first = layer({ revision: 0 })
    const second = layer({ revision: 0, text: 'hello there', staleAtMs: 5 })
    const layers = replaceWithRevision([first], second)
    expect(layers).toHaveLength(2)
    const [newest, oldest] = layerRevisions(layers, 'p1')
    expect(oldest!.revision).toBe(0)
    expect(newest!.revision).toBe(1)
    expect(newest!.text).toBe('hello there')
    expect(newest!.staleAtMs).toBeNull()
    // The older text is still readable, which is what an anchored highlight needs.
    expect(oldest!.text).toBe('hello world')
  })

  it('rule 5: a layer costs words and lines, never a page image', () => {
    expect(layerFootprint(layer())).toEqual({ lines: 2, words: 3, boxes: 3 })
  })
})

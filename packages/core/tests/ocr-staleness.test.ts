import { describe, expect, it } from 'vitest'
import type { PageTextLayer } from '../src/ocr/layer'
import {
  applyChange,
  clearStale,
  highlightsToReview,
  invalidatesLayer,
  rebuildPlan,
  searchAnswer,
  stalePages,
  type PageChangeKind,
} from '../src/ocr/staleness'

function layer(pageId: string, over: Partial<PageTextLayer> = {}): PageTextLayer {
  return {
    pageId,
    kind: 'recognized',
    text: 'page words',
    boxes: [{ text: 'pg1', x0: 10, y0: 20, x1: 50, y1: 32, line: 0, word: 0 }],
    revision: 0,
    staleAtMs: null,
    modelVersion: 'model-1',
    confidence: 0.9,
    rtl: false,
    ...over,
  }
}

const layers = [layer('p1'), layer('p2'), layer('p3')]

describe('TLR-008 a layer that stops matching its page', () => {
  it('rules 1 to 3: only a replaced, inserted or re-filed page invalidates a layer', () => {
    const table: Record<PageChangeKind, boolean> = {
      rotate: false,
      crop: false,
      reorder: false,
      replace: true,
      insert: true,
      'file-replaced': true,
    }
    for (const [change, expected] of Object.entries(table)) {
      expect(invalidatesLayer(change as PageChangeKind)).toBe(expected)
    }
  })

  it('rule 1: a rotation or a crop leaves every layer matching its page', () => {
    for (const change of ['rotate', 'crop', 'reorder'] as const) {
      expect(applyChange(layers, { change, pageId: 'p1', nowMs: 100 })).toEqual(layers)
    }
  })

  it('rule 2: a replaced page is marked and its neighbours are not', () => {
    const next = applyChange(layers, { change: 'replace', pageId: 'p2', nowMs: 100 })
    expect(stalePages(next)).toEqual(['p2'])
    expect(next[1]!.staleAtMs).toBe(100)
  })

  it('rule 3: a re-filed document marks every layer stale', () => {
    const next = applyChange(layers, { change: 'file-replaced', nowMs: 300 })
    expect(stalePages(next)).toEqual(['p1', 'p2', 'p3'])
  })

  it('a layer already stale keeps the time it went stale', () => {
    const already = [layer('p1', { staleAtMs: 50 })]
    expect(applyChange(already, { change: 'file-replaced', nowMs: 900 })[0]!.staleAtMs).toBe(50)
  })

  it('rule 5: a rebuild covers the stale pages only, and clears each as it finishes', () => {
    const next = applyChange(layers, { change: 'replace', pageId: 'p3', nowMs: 100 })
    expect(rebuildPlan(next)).toEqual(['p3'])
    expect(stalePages(clearStale(next, 'p3'))).toEqual([])
  })

  it('rule 4: a stale layer still answers search and says it is stale', () => {
    expect(searchAnswer(layer('p1'))).toBe('fresh')
    expect(searchAnswer(layer('p1', { staleAtMs: 10 }))).toBe('stale')
  })

  it('rule 6: a highlight that no longer matches is listed, not moved', () => {
    const highlight = { id: 'h1', pageId: 'p1', box: { x0: 12, y0: 22, x1: 40, y1: 30 } }
    const moved = { id: 'h2', pageId: 'p1', box: { x0: 200, y0: 400, x1: 240, y1: 410 } }
    const otherPage = { id: 'h3', pageId: 'p9', box: { x0: 0, y0: 0, x1: 1, y1: 1 } }
    expect(highlightsToReview(layers, [highlight, moved, otherPage])).toEqual(['h2'])
  })
})

import { describe, expect, it } from 'vitest'
import type { PageTextLayer } from '../src/ocr/layer'
import { MIN_QUERY_CHARS, contextLine, searchLayers } from '../src/ocr/search'

function layer(pageId: string, text: string, over: Partial<PageTextLayer> = {}): PageTextLayer {
  return {
    pageId,
    kind: 'native',
    text,
    boxes: [{ text: text.slice(0, 4), x0: 0, y0: 0, x1: 10, y1: 10, line: 0, word: 0 }],
    revision: 0,
    staleAtMs: null,
    modelVersion: null,
    confidence: null,
    rtl: false,
    ...over,
  }
}

describe('TLR-004 search across native and recognized text', () => {
  it('rule 8: a query under three characters is a hint, not a scan', () => {
    expect(searchLayers([layer('p1', 'alpha')], 'al')).toEqual({
      status: 'too-short',
      minimum: MIN_QUERY_CHARS,
    })
    expect(MIN_QUERY_CHARS).toBe(3)
  })

  it('rule 6: a document with no text at all says it has no text yet', () => {
    expect(searchLayers([layer('p1', '   ')], 'alpha')).toEqual({ status: 'no-text-yet' })
    expect(searchLayers([], 'alpha')).toEqual({ status: 'no-text-yet' })
  })

  it('rule 1: hits are grouped by page, in page order, with a count per page', () => {
    const result = searchLayers(
      [layer('p1', 'alpha beta'), layer('p2', 'nothing here'), layer('p3', 'alpha alpha')],
      'alpha',
    )
    if (result.status !== 'ok') throw new Error(result.status)
    expect(result.groups.map((g) => g.pageId)).toEqual(['p1', 'p3'])
    expect(result.groups.map((g) => g.count)).toEqual([1, 2])
    expect(result.total).toBe(3)
  })

  it('rule 2: a recognized hit carries its band and a native one does not', () => {
    const result = searchLayers(
      [
        layer('p1', 'alpha', { kind: 'recognized', confidence: 0.9, modelVersion: 'm' }),
        layer('p2', 'alpha'),
      ],
      'alpha',
    )
    if (result.status !== 'ok') throw new Error(result.status)
    expect(result.groups[0]!.hits[0]!.band).toBe('high')
    expect(result.groups[1]!.hits[0]!.band).toBeUndefined()
  })

  it('rule 3: a hit comes with the line it sits on and where the match starts', () => {
    const result = searchLayers([layer('p1', 'first line\nsecond alpha line\nthird')], 'alpha')
    if (result.status !== 'ok') throw new Error(result.status)
    const hit = result.groups[0]!.hits[0]!
    expect(hit.context).toBe('second alpha line')
    expect(hit.context.slice(hit.matchStart, hit.matchStart + hit.matchLength)).toBe('alpha')
  })

  it('rule 7: Arabic folds for matching and is reported as it was written', () => {
    const text = 'مَرْحَبًا بِالْعَالَمِ'
    const result = searchLayers(
      [layer('p1', text, { kind: 'recognized', confidence: 0.7 })],
      'مرحبا',
    )
    if (result.status !== 'ok') throw new Error(result.status)
    const hit = result.groups[0]!.hits[0]!
    expect(hit.context).toBe(text)
    expect(hit.context.slice(hit.matchStart, hit.matchStart + hit.matchLength)).toBe('مَرْحَبًا')
  })

  it('rule 3: a match on the first line starts at zero', () => {
    expect(contextLine('alpha then rest', 0, 5)).toEqual({
      context: 'alpha then rest',
      matchStart: 0,
      matchLength: 5,
    })
  })

  it('matching ignores case', () => {
    const result = searchLayers([layer('p1', 'Alpha')], 'alpha')
    if (result.status !== 'ok') throw new Error(result.status)
    expect(result.total).toBe(1)
  })

  it('rule 4: a hit carries where the match starts in the page text, for the jump', () => {
    const result = searchLayers([layer('p1', 'first line\nsecond gamma line')], 'gamma')
    if (result.status !== 'ok') throw new Error('expected a match')
    expect(result.groups[0]!.hits[0]!.offset).toBe('first line\nsecond '.length)
  })
})

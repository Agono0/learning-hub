/** Reader highlight anchors and merges (spec 18/03 ANN-001, ANN-002). */
import { describe, expect, it } from 'vitest'
import {
  HIGHLIGHT_COLORS,
  MAX_HIGHLIGHT_CHARS,
  MIN_QUOTE_CHARS,
  buildHighlightAnchor,
  cleanRects,
  hashBlock,
  isHighlightColor,
  mergeNotes,
  rangesOverlap,
  resolveHighlight,
  unionRange,
} from '../src/annotations/layer'
import { createAnchor } from '../src/anchors/index'

const block = 'The quick brown fox jumps over the lazy dog. The quick brown fox sleeps.'
const built = (start: number, end: number, path = 'p1', text = block) => {
  const r = buildHighlightAnchor(path, text, start, end)
  if (!r.ok) throw new Error(`anchor failed: ${r.error}`)
  return r.anchor
}

describe('highlight colors', () => {
  it('has four named colors and rejects anything else', () => {
    expect(HIGHLIGHT_COLORS).toEqual(['yellow', 'green', 'blue', 'pink'])
    for (const c of HIGHLIGHT_COLORS) expect(isHighlightColor(c)).toBe(true)
    expect(isHighlightColor('orange')).toBe(false)
    expect(isHighlightColor(undefined)).toBe(false)
  })
})

describe('block hash', () => {
  it('ignores whitespace runs and normalizes unicode', () => {
    expect(hashBlock('a  b\n\tc')).toBe(hashBlock('a b c'))
    expect(hashBlock('cafe\u0301')).toBe(hashBlock('caf\u00e9'))
    expect(hashBlock('a b')).not.toBe(hashBlock('a c'))
    expect(hashBlock('')).toMatch(/^[0-9a-f]{8}$/)
  })
})

describe('building an anchor', () => {
  it('keeps the quote, the range and the block hash', () => {
    const a = built(4, 9)
    expect(a.blockPath).toBe('p1')
    expect(a.text.quote).toBe('quick')
    expect(a.end).toBe(9)
    expect(a.blockHash).toBe(hashBlock(block))
  })

  it('refuses an empty, reversed or out-of-range selection', () => {
    expect(buildHighlightAnchor('p1', block, 5, 5)).toEqual({ ok: false, error: 'bad-range' })
    expect(buildHighlightAnchor('p1', block, 9, 4)).toEqual({ ok: false, error: 'bad-range' })
    expect(buildHighlightAnchor('p1', block, 0, block.length + 1)).toEqual({
      ok: false,
      error: 'bad-range',
    })
    expect(buildHighlightAnchor('p1', block, -1, 3)).toEqual({ ok: false, error: 'bad-range' })
    expect(buildHighlightAnchor('p1', block, 1.5, 4)).toEqual({ ok: false, error: 'bad-range' })
  })

  it('refuses a block with no path, a selection under the minimum, and one over the maximum', () => {
    expect(buildHighlightAnchor('', block, 0, 5)).toEqual({ ok: false, error: 'bad-block' })
    expect(buildHighlightAnchor('x'.repeat(201), block, 0, 5)).toEqual({
      ok: false,
      error: 'bad-block',
    })
    expect(buildHighlightAnchor('p1', block, 0, MIN_QUOTE_CHARS - 1)).toEqual({
      ok: false,
      error: 'too-short',
    })
    // Whitespace only is short once trimmed.
    expect(buildHighlightAnchor('p1', 'a   b', 1, 4)).toEqual({ ok: false, error: 'too-short' })
    const long = 'x'.repeat(MAX_HIGHLIGHT_CHARS + 1)
    expect(buildHighlightAnchor('p1', long, 0, long.length)).toEqual({
      ok: false,
      error: 'too-long',
    })
  })
})

describe('finding a highlight again', () => {
  it('is ok when the block still holds the quote at the same range', () => {
    const a = built(4, 9)
    expect(resolveHighlight(a, [{ path: 'p1', text: block }])).toEqual({
      status: 'ok',
      blockPath: 'p1',
      start: 4,
      end: 9,
    })
  })

  it('is ok after text is inserted before it, at the shifted range', () => {
    const a = built(4, 9)
    const shifted = `Note. ${block}`
    const r = resolveHighlight(a, [{ path: 'p1', text: shifted }])
    expect(r.status).toBe('ok')
    expect(shifted.slice(r.start!, r.end!)).toBe('quick')
  })

  it('is moved when the quote turns up in a different block', () => {
    const a = built(4, 9)
    const r = resolveHighlight(a, [
      { path: 'p1', text: 'Nothing familiar here at all.' },
      { path: 'p2', text: 'A sentence with quick inside it.' },
    ])
    expect(r).toEqual({ status: 'moved', blockPath: 'p2', start: 16, end: 21 })
  })

  it('is ambiguous when two places fit equally well and are equally near the old one', () => {
    // The quote sat at offset 6; the new text holds it at 3 and at 9, with no context to choose by.
    const a = built(6, 9, 'p1', 'xxxxxxfox')
    const r = resolveHighlight(a, [{ path: 'p1', text: 'AB fox & fox' }])
    expect(r.status).toBe('ambiguous')
    expect(r.start).toBeUndefined()
  })

  it('is ok at the stored position when the quote also repeats elsewhere', () => {
    const a = built(0, 7) // the first "Reading"
    const r = resolveHighlight(a, [{ path: 'p1', text: block }])
    expect(r.status).toBe('ok')
    expect(r.start).toBe(0)
  })

  it('is detached when the quote is gone, and keeps its own quote', () => {
    const a = built(4, 9)
    const r = resolveHighlight(a, [{ path: 'p1', text: 'The whole paragraph was rewritten.' }])
    expect(r).toEqual({ status: 'detached' })
    expect(a.text.quote).toBe('quick')
  })

  it('is detached when the block itself is gone and the quote is nowhere else', () => {
    const a = built(4, 9)
    expect(resolveHighlight(a, [{ path: 'other', text: 'unrelated words' }])).toEqual({
      status: 'detached',
    })
    expect(resolveHighlight(a, [])).toEqual({ status: 'detached' })
  })

  it('does not accept a fuzzy match in another block as moved', () => {
    const a = built(4, 9)
    const r = resolveHighlight(a, [{ path: 'p2', text: 'A sentence with quack inside it.' }])
    expect(r.status).toBe('detached')
  })

  it('anchors the same quote the same way twice', () => {
    const one = built(4, 9)
    const two = built(4, 9)
    expect(JSON.stringify(one)).toBe(JSON.stringify(two))
    expect(one.text).toEqual(createAnchor(block, 4, 9))
  })
})

describe('overlap and union', () => {
  it('treats touching ranges as separate and shared characters as overlapping', () => {
    expect(rangesOverlap({ start: 0, end: 5 }, { start: 5, end: 9 })).toBe(false)
    expect(rangesOverlap({ start: 0, end: 6 }, { start: 5, end: 9 })).toBe(true)
    expect(rangesOverlap({ start: 2, end: 3 }, { start: 0, end: 9 })).toBe(true)
    expect(rangesOverlap({ start: 0, end: 2 }, { start: 3, end: 4 })).toBe(false)
  })

  it('unions either way round', () => {
    expect(unionRange({ start: 3, end: 6 }, { start: 1, end: 4 })).toEqual({ start: 1, end: 6 })
    expect(unionRange({ start: 1, end: 4 }, { start: 3, end: 6 })).toEqual({ start: 1, end: 6 })
  })
})

describe('merging notes', () => {
  it('keeps both notes, older first', () => {
    expect(mergeNotes('first', 'second')).toBe('first\nsecond')
  })

  it('drops empties and repeats', () => {
    expect(mergeNotes(null, 'only')).toBe('only')
    expect(mergeNotes('  ', 'only')).toBe('only')
    expect(mergeNotes('same', 'same')).toBe('same')
    expect(mergeNotes(null, null)).toBeNull()
  })
})

describe('page rectangles', () => {
  it('accepts fractions inside the page', () => {
    expect(cleanRects([{ x: 0.1, y: 0.2, w: 0.3, h: 0.05 }])).toEqual([
      { x: 0.1, y: 0.2, w: 0.3, h: 0.05 },
    ])
    expect(cleanRects([])).toEqual([])
  })

  it('refuses a shape it cannot place', () => {
    expect(cleanRects(null)).toBeNull()
    expect(cleanRects('rects')).toBeNull()
    expect(cleanRects([{ x: 0.9, y: 0.1, w: 0.3, h: 0.1 }])).toBeNull()
    expect(cleanRects([{ x: 0, y: 0, w: 0, h: 0.1 }])).toBeNull()
    expect(cleanRects([{ x: 0, y: 0, w: 0.1 }])).toBeNull()
    expect(cleanRects([{ x: -0.1, y: 0, w: 0.1, h: 0.1 }])).toBeNull()
    expect(
      cleanRects(Array.from({ length: 65 }, () => ({ x: 0, y: 0, w: 0.1, h: 0.1 }))),
    ).toBeNull()
  })
})

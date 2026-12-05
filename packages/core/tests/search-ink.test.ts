import { describe, expect, it } from 'vitest'
import {
  applyRecognition,
  confidenceBand,
  countLineKey,
  emptyInkIndex,
  inkResultMark,
  jumpTarget,
  onPageDeleted,
  unrecognizedCount,
  type RecognizeRequest,
} from '../src/search/ink'

function request(over: Partial<RecognizeRequest> = {}): RecognizeRequest {
  return {
    pageId: 'p1',
    notebookId: 'n1',
    text: 'the mitochondria is the powerhouse',
    confidence: 0.93,
    modelVersion: 'v1',
    recognizedAt: '2026-01-01T00:00:00.000Z',
    optedIn: true,
    ...over,
  }
}

describe('ink in search (LSR-005)', () => {
  it('recognition is opt in, and nothing is indexed without it', () => {
    const refused = applyRecognition(emptyInkIndex(), request({ optedIn: false }))
    expect(refused).toEqual({ ok: false, reason: 'not-opted-in' })
    const empty = applyRecognition(emptyInkIndex(), request({ text: '   ' }))
    expect(empty).toEqual({ ok: false, reason: 'empty-text' })
  })

  it('a recognized page is indexed with its confidence band', () => {
    const outcome = applyRecognition(emptyInkIndex(), request())
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.index.pages).toHaveLength(1)
    expect(inkResultMark(outcome.index.pages[0]!)).toEqual({
      label: 'l6.search.ink.handwriting',
      band: 'high',
    })
    expect(confidenceBand(0.75)).toBe('medium')
    expect(confidenceBand(0.2)).toBe('low')
    expect(confidenceBand(Number.NaN)).toBe('low')
  })

  it('a re-run replaces the page text instead of adding a second row', () => {
    const first = applyRecognition(emptyInkIndex(), request())
    if (!first.ok) throw new Error('expected ok')
    const second = applyRecognition(
      first.index,
      request({ text: 'corrected text', confidence: 0.6 }),
    )
    if (!second.ok) throw new Error('expected ok')
    expect(second.replaced).toBe(true)
    expect(second.index.pages).toHaveLength(1)
    expect(second.index.pages[0]?.text).toBe('corrected text')
  })

  it('the count line names the pages that were not searched', () => {
    const outcome = applyRecognition(
      { pages: [], unrecognizedPageIds: ['p1', 'p2', 'p3'] },
      request(),
    )
    if (!outcome.ok) throw new Error('expected ok')
    const pages = [{ pageId: 'p1' }, { pageId: 'p2' }, { pageId: 'p3' }]
    expect(unrecognizedCount(pages, outcome.index)).toBe(2)
    expect(countLineKey(2)).toBe('l6.search.ink.unrecognized')
    expect(countLineKey(0)).toBe('l6.search.ink.allRecognized')
  })

  it('deleting a page deletes its recognized text, and a jump targets the region not the strokes', () => {
    const outcome = applyRecognition(emptyInkIndex(), request())
    if (!outcome.ok) throw new Error('expected ok')
    expect(onPageDeleted(outcome.index, 'p1').pages).toHaveLength(0)
    expect(jumpTarget(outcome.index.pages[0]!)).toEqual({ pageId: 'p1', highlight: 'region' })
  })
})

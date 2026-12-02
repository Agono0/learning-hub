/**
 * Link index integrity (spec 05.28, KNW-420).
 */
import { describe, expect, it } from 'vitest'
import {
  INTEGRITY_EXAMPLES,
  INTEGRITY_FRESH_MS,
  checkLinkIndex,
  linksInText,
} from '../src/links/integrity'

describe('linksInText', () => {
  it('reads plain, aliased, anchored and embedded links once each', () => {
    const text = 'a [[One]] b [[One]] c [[Two|alias]] d [[Three#Part]] e ![[Four]]'
    expect(linksInText(text)).toEqual(['One', 'Two', 'Three', 'Four'])
  })

  it('ignores text that is not a link', () => {
    expect(linksInText('no links here [brackets] [^note]')).toEqual([])
  })

  it('keeps the constants where the spec puts them', () => {
    expect(INTEGRITY_EXAMPLES).toBe(50)
    expect(INTEGRITY_FRESH_MS).toBe(60_000)
  })
})

describe('checkLinkIndex', () => {
  const now = 1_700_000_000_000
  const old = now - 10 * 60_000

  it('finds a link with no row and a row with no link', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text: 'see [[A]] and [[B]]', editedAt: old }],
      indexRows: [
        { pageId: 'p1', target: 'A' },
        { pageId: 'p1', target: 'Gone' },
      ],
      now,
    })
    expect(report.missing).toEqual([{ pageId: 'p1', target: 'B' }])
    expect(report.stale).toEqual([{ pageId: 'p1', target: 'Gone' }])
    expect(report.counts).toEqual({ missing: 1, stale: 1, parseErrors: 0 })
    expect(report.pagesChecked).toBe(1)
    expect(report.checkedAt).toBe(now)
  })

  it('skips a page edited in the last minute', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text: 'see [[A]]', editedAt: now - 30_000 }],
      indexRows: [],
      now,
    })
    expect(report.pagesChecked).toBe(0)
    expect(report.skippedFresh).toBe(1)
    expect(report.counts.missing).toBe(0)
  })

  it('lists a page that fails to parse and does not call its rows stale', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'bad', text: 'x', editedAt: old }],
      indexRows: [{ pageId: 'bad', target: 'A' }],
      now,
      parse: () => {
        throw new Error('unbalanced brackets')
      },
    })
    expect(report.parseErrors).toEqual([{ pageId: 'bad', message: 'unbalanced brackets' }])
    expect(report.counts).toEqual({ missing: 0, stale: 0, parseErrors: 1 })
  })

  it('keeps counts exact and examples capped at fifty', () => {
    const text = Array.from({ length: 80 }, (_, i) => `[[T${i}]]`).join(' ')
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text, editedAt: old }],
      indexRows: [],
      now,
    })
    expect(report.missing).toHaveLength(INTEGRITY_EXAMPLES)
    expect(report.counts.missing).toBe(80)
  })
})

import { describe, expect, it } from 'vitest'
import {
  anchorFor,
  onFontChange,
  recoverInBook,
  resolveAnchor,
  sameAnchor,
  type EpubAnchor,
} from '../src/reading/epub-anchor'

const text = 'The cell divides. Then it grows. See chapter 3.'

describe('EPUB anchors (EPB-002)', () => {
  it('an anchor is exact when the text is unchanged', () => {
    const anchor = anchorFor('ch1', text, 0, 17)
    expect(anchor.quote).toBe('The cell divides.')
    expect(resolveAnchor(anchor, text)).toEqual({ start: 0, end: 17, status: 'exact' })
  })

  it('the quote recovers the passage when the offsets moved', () => {
    const anchor = anchorFor('ch1', text, 0, 17)
    const shifted = `A new preface paragraph.\n\n${text}`
    const resolved = resolveAnchor(anchor, shifted)
    expect(resolved.status).toBe('quote')
    expect(shifted.slice(resolved.start, resolved.end)).toBe('The cell divides.')
  })

  it('when neither works the mark says it needs an anchor instead of landing somewhere plausible', () => {
    const anchor = anchorFor('ch1', text, 0, 17)
    const rewritten = 'Completely different words now.'
    expect(resolveAnchor(anchor, rewritten)).toEqual({ start: 0, end: 17, status: 'needsAnchor' })
  })

  it('five font changes move nothing, and the anchor is the same on another device', () => {
    let anchor: EpubAnchor = anchorFor('ch1', text, 0, 17)
    for (let i = 0; i < 5; i += 1) anchor = onFontChange(anchor)
    expect(resolveAnchor(anchor, text)).toEqual({ start: 0, end: 17, status: 'exact' })
    expect(sameAnchor(anchor, anchorFor('ch1', text, 0, 17))).toBe(true)
    expect(sameAnchor(anchor, anchorFor('ch2', text, 0, 17))).toBe(false)
  })
})

describe('recovering a mark the block resolver could not place', () => {
  const chapters = [
    { id: 'c1', text: 'The cell divides. Then it grows.' },
    { id: 'c2', text: 'See chapter 3 for the exception. Water matters.' },
  ]

  it('finds the quote in the chapter it moved to, and says where', () => {
    const hit = recoverInBook('See chapter 3', chapters)
    expect(hit).toEqual({ chapterId: 'c2', start: 0, end: 13 })
  })

  it('answers nothing when the quote is nowhere in this copy', () => {
    expect(recoverInBook('a sentence from another edition', chapters)).toBeNull()
  })

  it('does not search for an empty quote', () => {
    expect(recoverInBook('   ', chapters)).toBeNull()
  })

  it('takes the first chapter that carries the quote, in reading order', () => {
    const repeated = [
      { id: 'c1', text: 'nothing here' },
      { id: 'c2', text: 'Water matters.' },
      { id: 'c3', text: 'Water matters, again.' },
    ]
    expect(recoverInBook('Water matters', repeated)?.chapterId).toBe('c2')
  })
})

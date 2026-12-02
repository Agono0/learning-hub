import { describe, expect, it } from 'vitest'
import { createAnchor } from '../src/anchors'
import { checkStale } from '../src/excerpts/stale'

const doc = 'The quick brown fox jumps over the lazy dog'
const start = doc.indexOf('lazy dog')
const anchor = createAnchor(doc, start, start + 'lazy dog'.length)!
const makeAnchor = (s: number, e: number) => createAnchor(doc, s, e)

describe('moved or changed source (QTA-006)', () => {
  it('reports an unchanged quote as intact and asks nothing', () => {
    const check = checkStale(doc, 'lazy dog', anchor, makeAnchor)
    expect(check.state).toBe('intact')
    expect(check.needsDecision).toBe(false)
  })

  it('reports a quote that shifted as moved and offers a fresh anchor', () => {
    const edited = `Prologue. ${doc}`
    const shifted = checkStale(edited, 'lazy dog', anchor, (s, e) => createAnchor(edited, s, e))
    expect(shifted.state).toBe('moved')
    expect(shifted.start).toBe(start + 'Prologue. '.length)
    expect(shifted.reanchor?.start).toBe(start + 'Prologue. '.length)
  })

  it('reports edited source text as changed and keeps the quoted words', () => {
    // A word substituted inside the quote still resolves through the platform fuzzy pass, which is what makes
    // the change detectable. A word inserted breaks it into an orphan instead; that is the platform behaviour
    // and the orphan case below is the one that reports it.
    const long = 'The quick brown fox jumps over the lazy dog and then sleeps'
    const qStart = long.indexOf('jumps over the lazy dog')
    const longAnchor = createAnchor(long, qStart, qStart + 'jumps over the lazy dog'.length)!
    const edited = long.replace('lazy dog', 'lazy cat')
    const changed = checkStale(edited, 'jumps over the lazy dog', longAnchor, (s, e) =>
      createAnchor(edited, s, e),
    )
    expect(changed.state).toBe('changed')
    expect(changed.keptText).toBe('jumps over the lazy dog')
    expect(changed.needsDecision).toBe(true)
  })

  it('reports a quote whose anchor is gone as an orphan with no new anchor', () => {
    const rewritten = 'Nothing from the original page is here any more'
    const orphan = checkStale(rewritten, 'lazy dog', anchor, (s, e) =>
      createAnchor(rewritten, s, e),
    )
    expect(orphan).toEqual({
      state: 'orphan',
      start: null,
      reanchor: null,
      keptText: 'lazy dog',
      needsDecision: true,
    })
  })
})

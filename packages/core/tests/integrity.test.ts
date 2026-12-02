/**
 * Link index integrity (spec 05.28, KNW-420).
 */
import { describe, expect, it } from 'vitest'
import { INTEGRITY_EXAMPLES, INTEGRITY_FRESH_MS, linksInText } from '../src/links/integrity'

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

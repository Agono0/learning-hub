import { describe, expect, it } from 'vitest'
import { citationLine } from '../src/excerpts/citation'

describe('citation line (QTA-005)', () => {
  it('builds plain and rich forms with the page label', () => {
    const line = citationLine({
      title: 'On Reading',
      author: 'A. Reader',
      year: '2019',
      pageLabel: 'p. 42',
    })
    expect(line.plain).toBe('On Reading, A. Reader, 2019, p. 42')
    expect(line.rich).toBe('*On Reading*, A. Reader, 2019, p. 42')
    expect(line.missing).toEqual([])
  })

  it('names every missing field instead of guessing one', () => {
    const line = citationLine({ title: 'On Reading' })
    expect(line.missing).toEqual(['author', 'year'])
    expect(line.plain).toBe('On Reading')
  })

  it('says Untitled rather than leaving a hole, and still flags the title', () => {
    const line = citationLine({ author: 'A. Reader' })
    expect(line.plain).toBe('Untitled, A. Reader')
    expect(line.missing).toContain('title')
  })

  it('keeps the segment order for an Arabic source', () => {
    const line = citationLine({
      title: 'مقدمة',
      author: 'ابن خلدون',
      year: '1377',
      pageLabel: 'ص ٩',
    })
    expect(line.plain).toBe('مقدمة, ابن خلدون, 1377, ص ٩')
  })
})

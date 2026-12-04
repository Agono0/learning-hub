import { describe, expect, it } from 'vitest'
import { linesOf, splitRunByLinks } from '../src/reading/reader-line'

describe('links in a line', () => {
  it('the drawn text carries the label and the link says where it sits', () => {
    const [line] = linesOf('Go to [section three](chapter:ch2.xhtml#s3) now')
    expect(line!.text).toBe('Go to section three now')
    expect(line!.links).toEqual([{ start: 6, end: 19, target: 'chapter:ch2.xhtml#s3' }])
  })
  it('a line without links has no links field', () => {
    expect(linesOf('plain')[0]).not.toHaveProperty('links')
  })
  it('a run cut at the link boundaries reassembles to the run', () => {
    const links = [{ start: 6, end: 19, target: 't' }]
    const pieces = splitRunByLinks('Go to section three now', 0, links)
    expect(pieces.map((p) => p.text)).toEqual(['Go to ', 'section three', ' now'])
    expect(pieces.map((p) => p.link)).toEqual([null, 0, null])
    const tail = splitRunByLinks('ion three now', 10, links)
    expect(tail.map((p) => [p.text, p.link, p.start])).toEqual([
      ['ion three', 0, 10],
      [' now', null, 19],
    ])
  })
})

import { describe, expect, it } from 'vitest'
import { resolveLink } from '../src/reading/epub-links'

describe('following an in-prose link', () => {
  const spine = [{ id: 'ch1' }, { id: 'OEBPS/ch2.xhtml' }, { id: 'ch3' }]
  it('a chapter link lands on the spine item its file names, with or without a fragment', () => {
    expect(resolveLink('chapter:ch2.xhtml#s3', spine, 0)).toEqual({
      kind: 'chapter',
      ordinal: 1,
      fragment: 's3',
    })
    expect(resolveLink('chapter:../Text/CH3.html', spine, 0)).toEqual({
      kind: 'chapter',
      ordinal: 2,
      fragment: null,
    })
  })
  it('a bare fragment stays in the chapter being read', () => {
    expect(resolveLink('chapter:#top', spine, 2)).toEqual({
      kind: 'chapter',
      ordinal: 2,
      fragment: 'top',
    })
  })
  it('an address with a scheme leaves the book, and only web and mail addresses do', () => {
    expect(resolveLink('https://example.org/a', spine, 0)).toEqual({
      kind: 'external',
      url: 'https://example.org/a',
    })
    expect(resolveLink('//example.org/a', spine, 0)).toEqual({
      kind: 'external',
      url: 'https://example.org/a',
    })
    expect(resolveLink('javascript:alert(1)', spine, 0)).toEqual({ kind: 'missing' })
  })
  it('a target that is nowhere is missing and never throws', () => {
    expect(resolveLink('chapter:nope.xhtml', spine, 0)).toEqual({ kind: 'missing' })
    expect(resolveLink('', spine, 0)).toEqual({ kind: 'missing' })
    expect(resolveLink('chapter:%E0%A4%A.xhtml', spine, 0)).toEqual({ kind: 'missing' })
    expect(resolveLink('chapter:#x', [], 0)).toEqual({ kind: 'missing' })
  })
})

import { describe, expect, it } from 'vitest'
import {
  bookmarkMarkdown,
  bookmarkToLinkLine,
  linkLineToBookmark,
  parseBookmark,
  safeBookmarkUrl,
} from '../src/blocks/bookmark'
import { splitSegments } from '../src/blocks/live-preview'
import { ar } from '../src/i18n/catalogs/ar'

describe('safeBookmarkUrl', () => {
  it('accepts http and https and refuses everything else', () => {
    expect(safeBookmarkUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1')
    expect(safeBookmarkUrl('http://example.com')).toBe('http://example.com/')
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,x',
      'file:///etc/passwd',
      'ftp://x.test',
      'https://user:pw@example.com',
      'not a url',
      '',
      'https://a.test/ b',
    ])
      expect(safeBookmarkUrl(bad)).toBeNull()
  })
})

describe('bookmark segments and cards', () => {
  const md = bookmarkMarkdown('https://www.example.com/p', {
    title: 'عنوان الصفحة',
    description: 'وصف',
  })!

  it('is one bookmark segment between paragraphs', () => {
    expect(splitSegments(`a\n${md}\nb`).map((s) => s.kind)).toEqual([
      'paragraph',
      'bookmark',
      'paragraph',
    ])
  })

  it('parses a fetched card with host and Arabic title', () => {
    expect(parseBookmark(md)).toEqual({
      url: 'https://www.example.com/p',
      host: 'example.com',
      title: 'عنوان الصفحة',
      description: 'وصف',
      fetched: true,
      fetchedAt: null,
    })
  })

  it('falls back to a plain host card with no title', () => {
    const c = parseBookmark(bookmarkMarkdown('https://example.org/x')!)!
    expect(c).toMatchObject({ title: 'example.org', fetched: false, description: '' })
  })

  it('refuses a carrier whose address is a script link', () => {
    const evil = '<!--lh:block {"type":"bookmark","props":{"url":"javascript:alert(1)"}}-->x'
    expect(parseBookmark(evil)).toBeNull()
    expect(bookmarkMarkdown('javascript:alert(1)')).toBeNull()
  })

  it('keeps a title containing the comment terminator inside the carrier', () => {
    const t = bookmarkMarkdown('https://example.com', { title: 'a --> b' })!
    expect(t.split('-->').length).toBe(2)
    expect(parseBookmark(t)!.title).toBe('a --> b')
  })
})

describe('link and bookmark conversion (BLK-051.3)', () => {
  it('turns a bare or Markdown link line into a bookmark and back', () => {
    const b = linkLineToBookmark('[Docs](https://example.com/d)')!
    expect(parseBookmark(b)!.title).toBe('Docs')
    expect(bookmarkToLinkLine(b)).toBe('[Docs](https://example.com/d)')
    expect(bookmarkToLinkLine(linkLineToBookmark('https://example.com/d')!)).toBe(
      'https://example.com/d',
    )
  })

  it('leaves lines that are not exactly one address alone', () => {
    expect(linkLineToBookmark('see https://example.com now')).toBeNull()
    expect(linkLineToBookmark('[x](javascript:alert(1))')).toBeNull()
  })
})

describe('bookmark strings', () => {
  it('has Arabic text for both keys', () => {
    for (const k of ['open', 'plain'])
      expect(ar[`editor.render.bookmark.${k}`]).toMatch(/[\u0600-\u06FF]/)
  })
})

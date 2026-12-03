/**
 * Link hover preview content (spec 05 KNW-570). The excerpt is plain text of at most 300
 * characters, tags stop at three, a locked page shows nothing and a missing page says so.
 */
import { describe, expect, it } from 'vitest'
import {
  PREVIEW_EXCERPT_MAX,
  lockedPreview,
  missingPreview,
  pagePreview,
  plainPreviewText,
  takeCharacters,
} from '../src/knowledge/link-preview'

describe('plainPreviewText', () => {
  it('drops markdown and keeps the words', () => {
    const md = '# Title\n\nSome **bold** and _italic_ and `code` text.\n\n- one\n- two'
    expect(plainPreviewText(md)).toBe('Title\n\nSome bold and italic and code text.\n\none\ntwo')
  })

  it('keeps link text and wikilink labels, drops images and html', () => {
    const md =
      'See [the docs](https://x.test) and [[Other Page|that note]] ![img](a.png) <b>raw</b>'
    expect(plainPreviewText(md)).toBe('See the docs and that note raw')
  })

  it('drops fenced code and comments', () => {
    expect(plainPreviewText('a\n```js\nconst x = 1\n```\nb <!-- hidden -->c')).toBe('a\n\nb c')
  })

  it('caps at 300 characters by default and never splits a character', () => {
    const text = 'x'.repeat(400)
    expect(plainPreviewText(text)).toHaveLength(PREVIEW_EXCERPT_MAX)
    const emoji = '👍'.repeat(400)
    const cut = takeCharacters(emoji, 300)
    expect(Array.from(cut)).toHaveLength(300)
    expect(cut).toBe('👍'.repeat(300))
  })

  it('shows an escaped character as itself, so a tag at the start of a line keeps its hash', () => {
    expect(plainPreviewText('\\#alpha and \\*not emphasis\\*')).toBe('#alpha and *not emphasis*')
  })

  it('collapses runs of spaces and keeps paragraphs', () => {
    expect(plainPreviewText('a    b\n\n\n\nc')).toBe('a b\n\nc')
  })
})

describe('pagePreview', () => {
  it('shows the title, a plain excerpt and at most three tags', () => {
    const preview = pagePreview({
      title: 'Alpha',
      markdown: '#alpha #beta #gamma #delta\n\nBody **text**',
    })
    expect(preview.state).toBe('ok')
    expect(preview.title).toBe('Alpha')
    expect(preview.excerpt).toBe('#alpha #beta #gamma #delta\n\nBody text')
    expect(preview.tags).toHaveLength(3)
    expect(preview.tags).toEqual(['alpha', 'beta', 'delta'])
  })

  it('takes the tags property too and drops repeats', () => {
    const preview = pagePreview({
      title: 'A',
      markdown: '#alpha',
      properties: { tags: ['alpha', 'beta'] },
    })
    expect(preview.tags).toEqual(['alpha', 'beta'])
  })

  it('shows nothing at all for a locked page', () => {
    const preview = pagePreview({ title: 'Secret', markdown: 'text', locked: true })
    expect(preview).toEqual(lockedPreview())
    expect(preview.title).toBe('')
    expect(preview.excerpt).toBe('')
  })

  it('honours a shorter excerpt limit', () => {
    expect(pagePreview({ title: 'A', markdown: 'abcdefghij', max: 4 }).excerpt).toBe('abcd')
  })

  it('has a missing state that carries nothing', () => {
    expect(missingPreview()).toEqual({ state: 'missing', title: '', excerpt: '', tags: [] })
  })
})

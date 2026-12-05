import { describe, expect, it } from 'vitest'
import { embedMarkdown, findFileEmbeds, MAX_EMBEDS_PER_PAGE } from '../src/vault/embeds'

describe('findFileEmbeds', () => {
  it('lists embeds in reading order with alt text', () => {
    const md = 'a ![one](lh-file:AAA) b\n\n![](lh-file:BBB)'
    expect(findFileEmbeds(md).map((e) => [e.fileId, e.alt])).toEqual([
      ['AAA', 'one'],
      ['BBB', ''],
    ])
  })
  it('ignores code spans, fences and other schemes', () => {
    const md =
      '`![x](lh-file:AAA)`\n```\n![x](lh-file:BBB)\n```\n![x](https://e.com/a.png)\n![y](lh-file:CCC)'
    expect(findFileEmbeds(md).map((e) => e.fileId)).toEqual(['CCC'])
  })
  it('caps the number of embeds', () => {
    const md = Array.from({ length: 80 }, (_, i) => `![](lh-file:F${i})`).join('\n')
    expect(findFileEmbeds(md)).toHaveLength(MAX_EMBEDS_PER_PAGE)
  })
  it('builds markdown that findFileEmbeds reads back, with brackets removed from alt', () => {
    const md = embedMarkdown('XYZ', 'a [b]\nc')
    expect(findFileEmbeds(md)).toMatchObject([{ fileId: 'XYZ', alt: 'a b c' }])
  })
})

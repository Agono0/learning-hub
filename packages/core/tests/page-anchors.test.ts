import { describe, expect, it } from 'vitest'
import { filterAnchors, isLinkableHeading, pageAnchors } from '../src/pages/anchors'
import { normalizePageTarget } from '../src/pages/links'

const base = {
  pageId: 'p',
  parentId: null,
  props: {},
  position: 'a',
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
}
let n = 0
const block = (type: string, text: string, extra: Record<string, unknown> = {}) =>
  ({
    ...base,
    id: `B${String(++n).padStart(25, '0')}`,
    type,
    text: [{ t: text }],
    ...extra,
  }) as never

describe('pageAnchors', () => {
  it('lists headings in order, first of each text, and skips unlinkable ones', () => {
    const blocks = [
      block('heading', 'Intro', { props: { level: 1 } }),
      block('paragraph', 'Some text here'),
      block('heading', 'intro', { props: { level: 2 } }),
      block('heading', 'A | B', { props: { level: 2 } }),
      block('heading', 'مقدمة', { props: { level: 2 } }),
      block('heading', '   '),
      block('heading', 'Gone', { deletedAt: 5 }),
    ]
    const a = pageAnchors(blocks, 'p')
    expect(a.headings.map((h) => h.text)).toEqual(['Intro', 'مقدمة'])
    expect(a.headings.map((h) => h.level)).toEqual([1, 2])
    expect(a.blocks.map((b) => b.preview)).toContain('Some text here')
    expect(a.blocks.map((b) => b.preview)).not.toContain('Gone')
  })
  it('shortens long previews by characters and ignores other pages', () => {
    const long = 'س'.repeat(100)
    const a = pageAnchors(
      [block('paragraph', long), block('paragraph', 'x', { pageId: 'other' })],
      'p',
    )
    expect(a.blocks).toHaveLength(1)
    expect([...a.blocks[0].preview]).toHaveLength(83)
  })
  it('filters with link-target folding and checks heading text', () => {
    const items = [{ text: 'مقدِّمة' }, { text: 'Result' }]
    expect(filterAnchors(items, 'مقدمة')).toHaveLength(1)
    expect(filterAnchors(items, 'RES')).toHaveLength(1)
    expect(filterAnchors(items, '')).toHaveLength(2)
    expect(isLinkableHeading('a]')).toBe(false)
    expect(normalizePageTarget('Ab')).toBe('ab')
  })
})

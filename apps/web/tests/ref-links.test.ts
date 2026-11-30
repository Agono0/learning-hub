import { describe, expect, it } from 'vitest'
import {
  defaultRegistry,
  parseBlock,
  textToRuns,
  type Block,
} from '@learning-hub/core/blocks/index'
import type { Page } from '@learning-hub/core/pages/index'
import {
  anchorDomId,
  findRefSpans,
  refAt,
  resolveRefSpan,
  type RefContext,
} from '../src/components/pages/editor/refLinks'

const ID = '01HZX3K9M2Q4R5T6V7W8X9Y0ZA'

function page(id: string, title: string, over: Partial<Page> = {}): Page {
  return {
    id,
    workspaceId: 'w',
    parentId: null,
    kind: 'page',
    title,
    icon: null,
    cover: null,
    properties: {},
    position: 'a',
    locked: false,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
    ...over,
  } as Page
}
function block(id: string, pageId: string, type: string, text: string): Block {
  return parseBlock(
    defaultRegistry,
    {
      id,
      type,
      props: type === 'heading' ? { level: 1 } : {},
      text: textToRuns(text),
      position: 'a',
    },
    pageId,
  )
}

const pages = new Map([
  ['p1', page('p1', 'Notes')],
  ['p2', page('p2', 'عنوان')],
  ['p3', page('p3', 'Dup')],
  ['p4', page('p4', 'Dup')],
  ['p5', page('p5', 'Gone', { deletedAt: 9 })],
])
const blocks = [
  block(ID, 'p1', 'heading', 'Intro'),
  block('01HZX3K9M2Q4R5T6V7W8X9Y0ZB', 'p2', 'heading', 'مَرْحَبًا'),
]
const ctx: RefContext = { pages, workspaceId: 'w', currentPageId: 'p1', blocks }

describe('findRefSpans', () => {
  it('finds links with offsets, embeds and labels', () => {
    const text = `a [[Notes]] b ![[Notes#Intro]] c [[Notes|shown]]`
    const spans = findRefSpans(text)
    expect(spans.map((s) => [s.start, s.end, s.embed, s.label])).toEqual([
      [2, 11, false, 'Notes'],
      [14, 30, true, 'Intro'],
      [33, 48, false, 'shown'],
    ])
    expect(text.slice(spans[1].start, spans[1].end)).toBe('![[Notes#Intro]]')
  })
  it('uses UTF-16 offsets with Arabic text', () => {
    const text = 'مرحبا [[عنوان#مرحبا]]'
    const [s] = findRefSpans(text)
    expect(text.slice(s.start, s.end)).toBe('[[عنوان#مرحبا]]')
    expect(s.parsed).toEqual({ page: 'عنوان', heading: 'مرحبا' })
  })
  it('skips code spans, escaped brackets, unclosed and multi-line links', () => {
    expect(findRefSpans('`[[Notes]]`')).toEqual([])
    expect(findRefSpans('\\[[Notes]]')).toEqual([])
    expect(findRefSpans('[[Notes')).toEqual([])
    expect(findRefSpans('[[No\ntes]]')).toEqual([])
    expect(findRefSpans('`a` [[Notes]]')).toHaveLength(1)
  })
  it('does not treat an empty link as a span', () => {
    expect(findRefSpans('[[]]')).toEqual([])
  })
})

describe('refAt', () => {
  it('returns the span holding the offset, end exclusive', () => {
    const text = 'x [[Notes]] y'
    expect(refAt(text, 2)?.raw).toBe('Notes')
    expect(refAt(text, 10)?.raw).toBe('Notes')
    expect(refAt(text, 11)).toBeNull()
    expect(refAt(text, 0)).toBeNull()
  })
})

describe('resolveRefSpan', () => {
  const one = (t: string) => findRefSpans(t)[0]
  it('resolves a page, a heading and a block id', () => {
    expect(resolveRefSpan(one('[[Notes]]'), ctx)).toMatchObject({
      status: 'resolved',
      page: { id: 'p1' },
      anchor: { status: 'page' },
    })
    const h = resolveRefSpan(one('[[notes#intro]]'), ctx)
    expect(h.status === 'resolved' && h.anchor.block?.id).toBe(ID)
    const b = resolveRefSpan(one(`[[Notes#^${ID.toLowerCase()}]]`), ctx)
    expect(b.status === 'resolved' && b.anchor.block?.id).toBe(ID)
  })
  it('resolves an Arabic page and a heading with diacritics', () => {
    const r = resolveRefSpan(one('[[عنوان#مرحبا]]'), ctx)
    expect(r.status === 'resolved' && r.anchor.status).toBe('found')
  })
  it('same-page references use the current page', () => {
    const r = resolveRefSpan(one('[[#Intro]]'), ctx)
    expect(r.status === 'resolved' && r.page.id).toBe('p1')
    expect(r.status === 'resolved' && r.anchor.block?.id).toBe(ID)
    const other = resolveRefSpan(one('[[#Intro]]'), { ...ctx, currentPageId: 'p2' })
    expect(other.status === 'resolved' && other.anchor.status).toBe('missing')
  })
  it('keeps the page when the fragment is missing', () => {
    const r = resolveRefSpan(one('[[Notes#Nope]]'), ctx)
    expect(r.status).toBe('resolved')
    expect(r.status === 'resolved' && r.anchor.status).toBe('missing')
  })
  it('reports ambiguous, unresolved and deleted targets', () => {
    expect(resolveRefSpan(one('[[Dup]]'), ctx).status).toBe('ambiguous')
    expect(resolveRefSpan(one('[[Missing]]'), ctx).status).toBe('unresolved')
    expect(resolveRefSpan(one('[[Gone]]'), ctx).status).toBe('unresolved')
  })
  it('does not see pages of another workspace', () => {
    expect(resolveRefSpan(one('[[Notes]]'), { ...ctx, workspaceId: 'other' }).status).toBe(
      'unresolved',
    )
  })
})

describe('anchorDomId', () => {
  it('matches the block permalink hash', () => {
    expect(anchorDomId(ID)).toBe(`b-${ID}`)
  })
})

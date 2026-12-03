import { describe, expect, it } from 'vitest'
import type { Block } from '../src/blocks/tree'
import type { Run } from '../src/blocks/text'
import { bindAmbiguousLink, findAmbiguousLinks } from '../src/links/ambiguous'

let n = 0
const link = (title: string, extra: Record<string, unknown> = {}): Run => ({
  t: '\ufffc',
  ref: { kind: 'page', title, ...extra } as Run['ref'],
})
const block = (pageId: string, text: Run[], deletedAt: number | null = null): Block => ({
  id: `b${++n}`,
  pageId,
  parentId: null,
  type: 'paragraph',
  props: {} as Block['props'],
  text,
  position: String(n).padStart(4, '0'),
  createdAt: 0,
  updatedAt: 0,
  deletedAt,
})
const pages = [
  { id: 'src', title: 'Source', deletedAt: null },
  { id: 'm1', title: 'Mercury', deletedAt: null },
  { id: 'm2', title: 'mercury ', deletedAt: null },
  { id: 'm3', title: 'Mercury', deletedAt: 5 },
  { id: 'v', title: 'Venus', deletedAt: null },
]

describe('ambiguous links', () => {
  it('lists a title link that two live pages answer to, with both candidates', () => {
    const b = block('src', [{ t: 'see ' }, link('Mercury', { heading: 'Orbit' })])
    const found = findAmbiguousLinks([b], pages)
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({
      title: 'Mercury',
      heading: 'Orbit',
      runIndex: 1,
      embed: false,
    })
    expect(found[0]!.candidates.map((c) => c.pageId)).toEqual(['m1', 'm2'])
  })

  it('skips resolved, bound, single-title, deleted-block and alias-won links', () => {
    const blocks = [
      block('src', [link('Venus')]),
      block('src', [link('Mercury', { pageId: 'm1' })]),
      block('src', [link('Mercury')], 9),
    ]
    expect(findAmbiguousLinks(blocks, pages)).toEqual([])
    const aliased = findAmbiguousLinks([block('src', [link('Mercury')])], pages, [
      { pageId: 'v', alias: 'MERCURY' },
    ])
    expect(aliased).toEqual([])
  })

  it('binds one link to the chosen page and keeps the typed words', () => {
    const runs = [{ t: 'x' }, link('Mercury', { alias: 'the planet' })]
    const bound = bindAmbiguousLink(runs, 1, 'mercury', 'm2')!
    expect(bound[1]!.ref).toMatchObject({ pageId: 'm2', title: 'Mercury', alias: 'the planet' })
    expect(runs[1]!.ref).not.toHaveProperty('pageId')
  })

  it('returns null when the run moved, was bound already or changed title', () => {
    const runs = [link('Mercury')]
    expect(bindAmbiguousLink(runs, 3, 'Mercury', 'm1')).toBeNull()
    expect(bindAmbiguousLink(runs, 0, 'Venus', 'm1')).toBeNull()
    expect(bindAmbiguousLink([link('Mercury', { pageId: 'm1' })], 0, 'Mercury', 'm2')).toBeNull()
  })
})

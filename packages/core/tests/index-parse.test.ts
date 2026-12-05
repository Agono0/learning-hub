import { describe, expect, it } from 'vitest'
import { contentHashOf, parsePageIndex, targetKindOf } from '../src/link-index/parse'
import type { Page } from '../src/pages/types'
import type { Block } from '../src/blocks/tree'

const page = (id: string, title: string): Page => ({
  id,
  workspaceId: 'ws1',
  parentId: null,
  kind: 'doc',
  title,
  icon: null,
  cover: null,
  properties: {},
  width: null,
  position: 'a',
  locked: false,
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
  deletedRootId: null,
})

const block = (id: string, type: string, runs: Block['text']): Block => ({
  id,
  pageId: 'p1',
  parentId: null,
  type,
  props: {},
  text: runs,
  position: 'a',
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
})

const text = (t: string): Block['text'] => [{ t }]
const link = (title: string, embed = false): Block['text'] => [
  embed
    ? { t: title, ref: { kind: 'page', title, embed: true } }
    : { t: title, ref: { kind: 'page', title } },
]

const pages = new Map([
  ['p1', page('p1', 'Source')],
  ['p2', page('p2', 'Target')],
])

describe('parsing a page into index rows', () => {
  it('turns a link into one row that names the block it sits in', () => {
    const parsed = parsePageIndex({
      workspaceId: 'ws1',
      pageId: 'p1',
      pages,
      aliases: [],
      blocks: [block('b1', 'paragraph', link('Target'))],
    })
    expect(parsed.error).toBeUndefined()
    expect(parsed.rows).toHaveLength(1)
    const row = parsed.rows[0]!
    expect(row.targetKind).toBe('page')
    expect(row.targetId).toBe('p2')
    expect(row.linkType).toBe('link')
    expect(row.context).toBe('b1')
    expect(row.displayText).toBe('Target')
    expect(row.contentHash).toBe(parsed.contentHash)
  })

  it('marks an embed apart from a link', () => {
    const parsed = parsePageIndex({
      workspaceId: 'ws1',
      pageId: 'p1',
      pages,
      aliases: [],
      blocks: [block('b1', 'paragraph', link('Target', true))],
    })
    expect(parsed.rows[0]!.linkType).toBe('embed')
  })

  it('reads a heading target as a heading and a block target as a block', () => {
    expect(targetKindOf({ kind: 'page', targetHeading: 'Proof' })).toBe('heading')
    expect(targetKindOf({ kind: 'block', targetHeading: null })).toBe('block')
    expect(targetKindOf({ kind: 'page', targetHeading: null })).toBe('page')
  })

  it('gives the same hash for the same body and a different one after an edit', () => {
    const one = contentHashOf([block('b1', 'paragraph', link('Target'))])
    expect(one).toBe(contentHashOf([block('b1', 'paragraph', link('Target'))]))
    expect(one).not.toBe(contentHashOf([block('b1', 'paragraph', text('See Target now'))]))
  })

  it('indexes a mention of another page as its own row, not as a link', () => {
    const parsed = parsePageIndex({
      workspaceId: 'ws1',
      pageId: 'p1',
      pages,
      aliases: [],
      blocks: [block('b1', 'paragraph', text('The Target is described here'))],
    })
    expect(parsed.rows).toHaveLength(1)
    const row = parsed.rows[0]!
    expect(row.linkType).toBe('mention')
    expect(row.targetId).toBe('p2')
    expect(row.displayText).toBe('Target')
    expect(row.context).toBe('b1')
  })

  it('does not count the same text twice when it is already a link', () => {
    const parsed = parsePageIndex({
      workspaceId: 'ws1',
      pageId: 'p1',
      pages,
      aliases: [],
      blocks: [block('b1', 'paragraph', link('Target'))],
    })
    expect(parsed.rows).toHaveLength(1)
    expect(parsed.rows[0]!.linkType).toBe('link')
  })

  it('indexes a page with no links as no rows, not as an error', () => {
    const parsed = parsePageIndex({
      workspaceId: 'ws1',
      pageId: 'p1',
      pages,
      aliases: [],
      blocks: [
        block('h1', 'heading', text('Plain heading')),
        block('b1', 'paragraph', text('no links here')),
      ],
    })
    expect(parsed.rows).toEqual([])
    expect(parsed.error).toBeUndefined()
  })
})

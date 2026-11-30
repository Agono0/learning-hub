/**
 * Which step resolved a link (spec 05 KNW-247): page id, block id, heading id, alias, then exact
 * title, recorded per row so a later rename can be explained without re-parsing the page.
 */
import { describe, expect, it } from 'vitest'
import type { Block } from '../src/blocks/index'
import { parsePageIndex } from '../src/link-index/parse'
import type { Page, PageAlias } from '../src/pages/types'

const page = (id: string, title: string): Page =>
  ({
    id,
    workspaceId: 'w',
    parentId: null,
    title,
    icon: null,
    cover: null,
    position: 0,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }) as Page

const refBlock = (id: string, ref: Record<string, unknown>): Block =>
  ({
    id,
    pageId: 'source',
    parentId: null,
    type: 'paragraph',
    props: {},
    text: [{ t: 'see ', ref }],
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }) as unknown as Block

const pages = new Map<string, Page>([
  ['source', page('source', 'Source')],
  ['budget', page('budget', 'Budget 2026')],
  ['other', page('other', 'Other')],
])
const aliases: PageAlias[] = [{ workspaceId: 'w', pageId: 'budget', alias: 'Money' }]

const rowsFor = (ref: Record<string, unknown>) =>
  parsePageIndex({
    workspaceId: 'w',
    pageId: 'source',
    blocks: [refBlock('b1', ref)],
    pages,
    aliases,
  }).rows

describe('resolved kind', () => {
  it('records a page id target as page-id', () => {
    expect(rowsFor({ kind: 'page', pageId: 'budget' })[0].resolvedKind).toBe('page-id')
  })

  it('records an alias target as alias and keeps the typed text', () => {
    const [row] = rowsFor({ kind: 'page', title: 'Money' })
    expect(row.resolvedKind).toBe('alias')
    expect(row.typedTarget).toBe('Money')
  })

  it('records an exact title as title', () => {
    expect(rowsFor({ kind: 'page', title: 'Budget 2026' })[0].resolvedKind).toBe('title')
  })

  it('records a block target as block-id', () => {
    const blockRef = refBlock('b2', { kind: 'block', blockId: 'B1' })
    const target = { ...refBlock('B1', {}), pageId: 'other' }
    const rows = parsePageIndex({
      workspaceId: 'w',
      pageId: 'source',
      blocks: [blockRef, target],
      pages,
      aliases,
    }).rows
    expect(rows[0].resolvedKind).toBe('block-id')
  })

  it('leaves an unresolved target with no kind', () => {
    const [row] = rowsFor({ kind: 'page', title: 'Nothing Here' })
    expect(row.resolvedKind).toBeNull()
    expect(row.typedTarget).toBe('Nothing Here')
  })
})

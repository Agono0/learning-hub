/**
 * Which step resolved a link (spec 05 KNW-247): page id, block id, heading id, alias, then exact
 * title, recorded per row so a later rename can be explained without re-parsing the page.
 */
import { describe, expect, it } from 'vitest'
import type { Block } from '../src/blocks/index'
import { parsePageIndex } from '../src/link-index/parse'
import { repairReport, resolutionCounts } from '../src/link-index/resolve'
import type { Page } from '../src/pages/types'
import type { PageAlias } from '../src/pages/links'

const page = (id: string, title: string): Page => ({
  id,
  workspaceId: 'w',
  parentId: null,
  kind: 'doc',
  title,
  icon: null,
  cover: null,
  properties: {},
  width: null,
  position: 'a0',
  locked: false,
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
  deletedRootId: null,
})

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

describe('repair report', () => {
  it('names an alias that a rebuild removed', () => {
    const lines = repairReport(
      [{ id: 'r1', resolvedKind: 'alias', typedTarget: 'Money' }],
      [{ id: 'r1', resolvedKind: null, typedTarget: 'Money' }],
    )
    expect(lines).toEqual([{ key: 'index.resolve.alias-removed', params: { alias: 'Money' } }])
  })

  it('says nothing when the link still resolves or never resolved', () => {
    expect(
      repairReport(
        [{ id: 'r1', resolvedKind: 'alias', typedTarget: 'Money' }],
        [{ id: 'r1', resolvedKind: 'title', typedTarget: 'Money' }],
      ),
    ).toEqual([])
    expect(
      repairReport(
        [{ id: 'r2', resolvedKind: null, typedTarget: 'Gone' }],
        [{ id: 'r2', resolvedKind: null, typedTarget: 'Gone' }],
      ),
    ).toEqual([])
  })
})

describe('resolution counts', () => {
  it('counts each kind and puts a row with no kind under none', () => {
    const counts = resolutionCounts([
      { id: 'a', resolvedKind: 'page-id', typedTarget: 'p' },
      { id: 'b', resolvedKind: 'alias', typedTarget: 'Money' },
      { id: 'c', resolvedKind: null, typedTarget: 'Gone' },
    ])
    expect(counts['page-id']).toBe(1)
    expect(counts.alias).toBe(1)
    expect(counts.none).toBe(1)
    expect(counts.title).toBe(0)
  })

  it('counts a card embed row under card-id instead of leaving it undefined', () => {
    const counts = resolutionCounts([
      { id: 'a', resolvedKind: 'card-id', typedTarget: null },
      { id: 'b', resolvedKind: 'card-id', typedTarget: null },
    ])
    expect(counts['card-id']).toBe(2)
    expect(counts.none).toBe(0)
  })
})

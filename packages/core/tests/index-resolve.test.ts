import { describe, expect, it } from 'vitest'
import {
  aliasRemovedReport,
  ambiguityOptions,
  buildTargetIndex,
  resolveTarget,
  resolvedTarget,
} from '../src/link-index/resolve'

const index = buildTargetIndex({
  pages: [
    { id: 'p1', title: 'Alpha', aliases: ['First'] },
    { id: 'p2', title: 'Beta' },
    { id: 'p3', title: 'مُقَدِّمة' },
  ],
  blocks: [{ id: 'b1', pageId: 'p2' }],
  headings: [{ id: 'h1', pageId: 'p1' }],
})

describe('resolution order', () => {
  it('resolves a page id first', () => {
    expect(resolveTarget(index, { raw: 'p1' })).toMatchObject({
      status: 'resolved',
      kind: 'page-id',
      pageId: 'p1',
    })
  })

  it('resolves a block id to the page it lives on', () => {
    expect(resolveTarget(index, { raw: 'b1' })).toMatchObject({
      status: 'resolved',
      kind: 'block-id',
      pageId: 'p2',
    })
  })

  it('resolves a heading id', () => {
    expect(resolveTarget(index, { raw: 'h1' })).toMatchObject({
      status: 'resolved',
      kind: 'heading-id',
      pageId: 'p1',
    })
  })

  it('resolves an alias and records the alias used', () => {
    expect(resolveTarget(index, { raw: 'first' })).toEqual({
      status: 'resolved',
      kind: 'alias',
      pageId: 'p1',
      alias: 'first',
      candidates: [],
    })
  })

  it('resolves an exact title after normalization', () => {
    expect(resolveTarget(index, { raw: '  alpha ' })).toMatchObject({
      status: 'resolved',
      kind: 'title',
      pageId: 'p1',
    })
  })

  it('normalizes Arabic diacritics for a title match', () => {
    expect(resolveTarget(index, { raw: 'مقدمة' })).toMatchObject({
      status: 'resolved',
      kind: 'title',
      pageId: 'p3',
    })
  })

  it('never resolves a partial title', () => {
    expect(resolveTarget(index, { raw: 'alph' }).status).toBe('unresolved')
  })

  it('is unresolved for an empty target', () => {
    expect(resolveTarget(index, { raw: '   ' }).status).toBe('unresolved')
  })
})

describe('ambiguity', () => {
  const duplicated = buildTargetIndex({
    pages: [
      { id: 'x1', title: 'Same' },
      { id: 'x2', title: 'same' },
    ],
  })

  it('offers both pages instead of guessing', () => {
    const resolution = resolveTarget(duplicated, { raw: 'Same' })
    expect(resolution.status).toBe('ambiguous')
    expect(resolution.pageId).toBeNull()
    expect(ambiguityOptions(resolution).sort()).toEqual(['x1', 'x2'])
  })

  it('has no ambiguity options for a resolved link', () => {
    expect(ambiguityOptions(resolveTarget(index, { raw: 'p1' }))).toEqual([])
  })
})

describe('explicit ids', () => {
  it('never falls back to a title match', () => {
    const resolution = resolveTarget(index, { raw: 'Alpha', explicitId: true })
    expect(resolution.status).toBe('unresolved')
    expect(resolution.kind).toBe('none')
  })

  it('still resolves an explicit page id', () => {
    expect(resolveTarget(index, { raw: 'p1', explicitId: true }).status).toBe('resolved')
  })

  it('resolves a block id on another page, because block ids are global', () => {
    expect(resolveTarget(index, { raw: 'b1', explicitId: true })).toMatchObject({
      kind: 'block-id',
      pageId: 'p2',
    })
  })
})

describe('stored resolution', () => {
  it('keeps the resolved page and kind apart from the typed target', () => {
    const resolution = resolveTarget(index, { raw: 'first' })
    expect(resolvedTarget(resolution)).toEqual({
      resolvedPageId: 'p1',
      resolvedKind: 'alias',
      alias: 'first',
    })
  })

  it('stores nothing resolved for an unresolved link', () => {
    expect(resolvedTarget(resolveTarget(index, { raw: 'nope' }))).toEqual({
      resolvedPageId: null,
      resolvedKind: 'none',
      alias: null,
    })
  })

  it('names the removed alias in the repair report', () => {
    expect(aliasRemovedReport('First')).toEqual({
      key: 'index.resolve.alias-removed',
      params: { alias: 'First' },
    })
  })
})

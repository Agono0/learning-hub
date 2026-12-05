import { describe, expect, it } from 'vitest'
import {
  addCounts,
  codePointLength,
  countChanges,
  textEditSize,
  type BlockEdit,
} from '../src/pages/change-count'
import {
  buildSummary,
  clausesFromCounts,
  countsAsView,
  pluralCategory,
  shouldShowBanner,
} from '../src/pages/change-summary'

const H = 3_600_000
const e = (p: Partial<BlockEdit>): BlockEdit => ({ blockId: 'b1', kind: 'text', at: 0, ...p })

describe('change counting (PGS-505)', () => {
  it('needs 5 characters for a text edit', () => {
    expect(countChanges([e({ before: 'abc', after: 'abcd' })]).blocks).toBe(0)
    expect(countChanges([e({ before: 'abc', after: 'abcdefgh' })]).blocks).toBe(1)
  })
  it('counts identical saves as 0', () => {
    expect(textEditSize('same', 'same')).toBe(0)
    expect(countChanges([e({ kind: 'format', before: 'x', after: 'x' })]).blocks).toBe(0)
  })
  it('counts code points, not UTF-16 units', () => {
    expect(codePointLength('😀😀')).toBe(2)
    expect(countChanges([e({ before: '', after: 'مرحبا' })]).blocks).toBe(1)
  })
  it('counts format-only edits once per block per hour', () => {
    const f = (at: number, blockId = 'b1') =>
      e({ kind: 'format', before: 'a', after: 'b', at, blockId })
    expect(countChanges([f(1), f(2), f(3)]).blocks).toBe(1)
    expect(countChanges([f(1), f(H + 1)]).blocks).toBe(2)
    expect(countChanges([f(1), f(2, 'b2')]).blocks).toBe(2)
  })
  it('counts a move once and a property once', () => {
    const c = countChanges([e({ kind: 'move' }), e({ kind: 'property', blockId: 'p' })])
    expect(c).toEqual({ blocks: 1, properties: 1, bot: 0 })
  })
  it('keeps bot edits separate', () => {
    const c = countChanges([e({ kind: 'structure', bot: true }), e({ kind: 'structure' })])
    expect(c).toEqual({ blocks: 1, properties: 0, bot: 1 })
    expect(addCounts(c, c)).toEqual({ blocks: 2, properties: 0, bot: 2 })
  })
})

describe('change summary (PGS-503)', () => {
  const clauses = clausesFromCounts(
    { added: 2, edited: 1, removed: 4 },
    { renamedTo: 'Plan', movedTo: 'Notes' },
  )
  it('uses fixed templates in English', () => {
    expect(
      buildSummary(clausesFromCounts({ added: 1, edited: 0, removed: 0 }), { locale: 'en' }),
    ).toBe('Added 1 block')
    expect(
      buildSummary(clausesFromCounts({ added: 2, edited: 3, removed: 0 }), { locale: 'en' }),
    ).toBe('Added 2 blocks, Edited 3 blocks')
    expect(
      buildSummary(clausesFromCounts({ added: 0, edited: 0, removed: 5 }, { renamedTo: 'Plan' }), {
        locale: 'en',
      }),
    ).toBe('Removed 5 blocks, Renamed to Plan')
  })
  it('uses fixed templates in Arabic with digit setting', () => {
    const s = buildSummary(clausesFromCounts({ added: 2, edited: 0, removed: 0 }), {
      locale: 'ar',
      arabicIndicDigits: true,
    })
    expect(s).toBe('أضاف ٢ كتلتين')
    expect(
      buildSummary(clausesFromCounts({ added: 0, edited: 0, removed: 0 }, { movedTo: 'س' }), {
        locale: 'ar',
      }),
    ).toBe('نُقلت إلى س')
  })
  it('lists three clauses then "and more"', () => {
    expect(buildSummary(clauses, { locale: 'en' })).toBe(
      'Added 2 blocks, Edited 1 block, Removed 4 blocks, and more',
    )
  })
  it('names two editors then counts the rest', () => {
    const s = buildSummary(clausesFromCounts({ added: 1, edited: 0, removed: 0 }), {
      locale: 'en',
      editors: ['Ann', 'Bo', 'Cy', 'Di'],
    })
    expect(s).toBe('Added 1 block by Ann, Bo +2 others')
  })
  it('caps at 140 characters', () => {
    const s = buildSummary([{ kind: 'renamed', title: 'x'.repeat(300) }], { locale: 'en' })
    expect(Array.from(s).length).toBe(140)
  })
  it('follows the six Arabic plural categories', () => {
    expect([0, 1, 2, 3, 11, 100].map((n) => pluralCategory('ar', n))).toEqual([
      'zero',
      'one',
      'two',
      'few',
      'many',
      'other',
    ])
  })
})

describe('since-you-viewed banner (PGS-500)', () => {
  const base = {
    lastViewedAt: 10,
    counts: { blocks: 3, properties: 0, bot: 0 },
    headingChanged: false,
    editorCount: 1,
    latestChangeAt: 50,
  }
  it('shows nothing on a first view', () => {
    expect(shouldShowBanner({ ...base, lastViewedAt: null }).show).toBe(false)
  })
  it('needs 3 blocks or a heading', () => {
    expect(shouldShowBanner(base).show).toBe(true)
    expect(shouldShowBanner({ ...base, counts: { blocks: 2, properties: 0, bot: 0 } }).show).toBe(
      false,
    )
    expect(
      shouldShowBanner({
        ...base,
        counts: { blocks: 1, properties: 0, bot: 0 },
        headingChanged: true,
      }).reason,
    ).toBe('heading')
  })
  it('stays dismissed until the next change', () => {
    expect(shouldShowBanner({ ...base, dismissedAt: 60 }).reason).toBe('dismissed')
    expect(shouldShowBanner({ ...base, dismissedAt: 40 }).show).toBe(true)
  })
  it('counts a view only after 3 seconds', () => {
    expect(countsAsView(3000)).toBe(false)
    expect(countsAsView(3001)).toBe(true)
  })
})

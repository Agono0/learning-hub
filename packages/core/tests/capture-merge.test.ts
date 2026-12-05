/** Merge and split of captures (spec 17.26, MSC-001 and MSC-002). */
import { describe, expect, it } from 'vitest'
import {
  MAX_MERGE_ITEMS,
  MAX_SPLIT_PARTS,
  mergeDaysLeft,
  mergeKey,
  planMerge,
  planSplit,
  planUndoMerge,
  captureSourceLabel,
  unionTags,
  type MergeInput,
} from '../src/capture/organize-merge'

const item = (id: number, over: Partial<MergeInput> = {}): MergeInput => ({
  id,
  text: `note ${id}`,
  sourceTitle: null,
  sourceUrl: null,
  tags: [],
  createdAt: `2026-12-0${id}T10:00:00.000Z`,
  ...over,
})

const NOW = new Date('2026-12-02T12:00:00.000Z')

describe('captureSourceLabel', () => {
  it('prefers the title, then the host without www, then a number', () => {
    expect(
      captureSourceLabel({ id: 1, sourceTitle: ' Paper ', sourceUrl: 'https://a.org/x' }),
    ).toBe('Paper')
    expect(captureSourceLabel({ id: 1, sourceTitle: null, sourceUrl: 'https://www.a.org/x' })).toBe(
      'a.org',
    )
    expect(captureSourceLabel({ id: 7, sourceTitle: '  ', sourceUrl: null })).toBe('Capture 7')
  })
  it('keeps an unparseable url as written', () => {
    expect(captureSourceLabel({ id: 1, sourceTitle: null, sourceUrl: 'not a url' })).toBe(
      'not a url',
    )
  })
})

describe('unionTags', () => {
  it('keeps the first spelling and drops case duplicates and blanks', () => {
    expect(
      unionTags([
        ['Bio', ' ', 'chem'],
        ['bio', 'Chem', 'phys'],
      ]),
    ).toEqual(['Bio', 'chem', 'phys'])
  })
})

describe('planMerge (MSC-001)', () => {
  it('refuses fewer than two, more than the cap, duplicates and all-empty', () => {
    expect(planMerge([item(1)], NOW)).toEqual({ ok: false, error: 'too-few' })
    const many = Array.from({ length: MAX_MERGE_ITEMS + 1 }, (_, i) =>
      item(i + 1, { createdAt: '2026-12-01T00:00:00Z' }),
    )
    expect(planMerge(many, NOW)).toEqual({ ok: false, error: 'too-many' })
    expect(planMerge([item(1), item(1)], NOW)).toEqual({ ok: false, error: 'duplicate-id' })
    expect(planMerge([item(1, { text: ' ' }), item(2, { text: '\n' })], NOW)).toEqual({
      ok: false,
      error: 'empty',
    })
  })

  it('orders oldest first no matter the click order, and lists sources', () => {
    const r = planMerge(
      [
        item(3, { text: 'third', sourceUrl: 'https://www.c.org/p' }),
        item(1, { text: 'first', sourceTitle: 'Book' }),
        item(2, { text: 'second' }),
      ],
      NOW,
    )
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.plan.trashIds).toEqual([1, 2, 3])
    expect(r.plan.body.indexOf('first')).toBeLessThan(r.plan.body.indexOf('second'))
    expect(r.plan.body.indexOf('second')).toBeLessThan(r.plan.body.indexOf('third'))
    expect(r.plan.sources.map((s) => s.label)).toEqual(['Book', 'Capture 2', 'c.org'])
    expect(r.plan.body).toContain('Source: c.org (https://www.c.org/p)')
    expect(r.plan.body).toContain('Merged from 3 captures:')
  })

  it('keeps each original text whole under its own heading', () => {
    const r = planMerge([item(1, { text: '# Cells\nmitosis' }), item(2, { text: 'osmosis' })], NOW)
    if (!r.ok) throw new Error('plan failed')
    expect(r.plan.body).toContain('## Cells\n\nSource: Capture 1\n\n# Cells\nmitosis')
    expect(r.plan.body).toContain('## osmosis')
  })

  it('unions tags and moves every attachment once', () => {
    const r = planMerge(
      [
        item(1, { tags: ['a', 'B'], attachmentIds: [10, 11] }),
        item(2, { tags: ['b', 'c'], attachmentIds: [11, 12] }),
      ],
      NOW,
    )
    if (!r.ok) throw new Error('plan failed')
    expect(r.plan.tags).toEqual(['a', 'B', 'c'])
    expect(r.plan.attachmentIds).toEqual([10, 11, 12])
  })

  it('records originals and a 30 day expiry', () => {
    const r = planMerge([item(1, { tags: ['x'] }), item(2)], NOW)
    if (!r.ok) throw new Error('plan failed')
    expect(r.plan.record.originals).toHaveLength(2)
    expect(r.plan.record.expiresAt).toBe('2027-01-01T12:00:00.000Z')
    expect(r.plan.record.key).toBe(mergeKey(NOW, 1))
    // The record owns its own tag arrays.
    r.plan.record.originals[0]!.tags.push('mutated')
    expect(r.plan.record.originals[1]!.tags).toEqual([])
  })

  it('does not merge a skipped empty capture into the body but still trashes it', () => {
    const r = planMerge(
      [item(1, { text: 'a' }), item(2, { text: '  ' }), item(3, { text: 'c' })],
      NOW,
    )
    if (!r.ok) throw new Error('plan failed')
    expect(r.plan.sources.map((s) => s.id)).toEqual([1, 3])
    expect(r.plan.trashIds).toEqual([1, 2, 3])
  })

  it('refuses a merged body over the size ceiling', () => {
    const big = 'x'.repeat(120_000)
    expect(planMerge([item(1, { text: big }), item(2, { text: big })], NOW)).toEqual({
      ok: false,
      error: 'too-long',
    })
  })
})

describe('planUndoMerge (MSC-001 rule 6)', () => {
  it('restores the originals inside the window, with attachment owners', () => {
    const r = planMerge([item(1, { attachmentIds: [5] }), item(2)], NOW)
    if (!r.ok) throw new Error('plan failed')
    const undo = planUndoMerge(r.plan.record, new Date('2026-12-20T00:00:00Z'))
    expect(undo.ok).toBe(true)
    if (!undo.ok) return
    expect(undo.plan.restore.map((o) => o.id)).toEqual([1, 2])
    expect(undo.plan.attachmentOwners).toEqual({ 1: [5] })
  })
  it('refuses after the window and for an empty record', () => {
    const r = planMerge([item(1), item(2)], NOW)
    if (!r.ok) throw new Error('plan failed')
    expect(planUndoMerge(r.plan.record, new Date('2027-01-02T00:00:00Z'))).toEqual({
      ok: false,
      error: 'expired',
    })
    expect(planUndoMerge({ ...r.plan.record, originals: [] }, NOW)).toEqual({
      ok: false,
      error: 'empty-record',
    })
  })
  it('counts whole days left, never negative', () => {
    const r = planMerge([item(1), item(2)], NOW)
    if (!r.ok) throw new Error('plan failed')
    expect(mergeDaysLeft(r.plan.record, NOW)).toBe(30)
    expect(mergeDaysLeft(r.plan.record, new Date('2027-02-01T00:00:00Z'))).toBe(0)
  })
})

describe('planSplit (MSC-002)', () => {
  it('cuts at blank lines', () => {
    const r = planSplit('one line\nsame para\n\n\n\nsecond para\n\nthird para', 'paragraph')
    expect(r.ok && r.parts.map((p) => p.text)).toEqual([
      'one line\nsame para',
      'second para',
      'third para',
    ])
  })
  it('cuts before each heading and keeps the heading with its text', () => {
    const r = planSplit('intro text\n# A\nalpha\n## B\nbeta', 'heading')
    expect(r.ok && r.parts.map((p) => p.text)).toEqual(['intro text', '# A\nalpha', '## B\nbeta'])
    expect(r.ok && r.parts[1]!.preview).toBe('A')
  })
  it('cuts at === lines only', () => {
    const r = planSplit('alpha\n\nstill alpha\n===\nbeta\n=====\ngamma', 'marker')
    expect(r.ok && r.parts.map((p) => p.text)).toEqual(['alpha\n\nstill alpha', 'beta', 'gamma'])
  })
  it('never cuts inside a fenced block', () => {
    const r = planSplit('before\n\n```js\nlet a\n\nlet b\n```\n\nafter', 'paragraph')
    expect(r.ok && r.parts.map((p) => p.text)).toEqual([
      'before',
      '```js\nlet a\n\nlet b\n```',
      'after',
    ])
  })
  it('folds a fragment into the previous piece', () => {
    const r = planSplit('long enough paragraph\n\nx\n\nanother real paragraph', 'paragraph')
    expect(r.ok && r.parts.map((p) => p.text)).toEqual([
      'long enough paragraph\n\nx',
      'another real paragraph',
    ])
  })
  it('says there is nothing to split for one piece', () => {
    expect(planSplit('just one paragraph', 'paragraph')).toEqual({
      ok: false,
      error: 'nothing-to-split',
    })
    expect(planSplit('   ', 'heading')).toEqual({ ok: false, error: 'nothing-to-split' })
  })
  it('refuses more pieces than the cap', () => {
    const many = Array.from({ length: MAX_SPLIT_PARTS + 1 }, (_, i) => `para ${i}`).join('\n\n')
    expect(planSplit(many, 'paragraph')).toEqual({ ok: false, error: 'too-many-parts' })
  })
  it('accepts CRLF input', () => {
    const r = planSplit('aa1\r\n\r\nbb2', 'paragraph')
    expect(r.ok && r.parts.length).toBe(2)
  })
})

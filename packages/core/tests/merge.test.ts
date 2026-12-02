/**
 * Merge rules (spec 05.49, KNW-620 to KNW-622).
 */
import { describe, expect, it } from 'vitest'
import { planMergePreview, sourceHeading } from '../src/knowledge/merge'
import type { MergeNote } from '../src/knowledge/merge'

const note = (over: Partial<MergeNote> = {}): MergeNote => ({
  id: 'n-target',
  title: 'Target',
  body: 'target body',
  aliases: [],
  tags: [],
  properties: {},
  workspaceId: 'w1',
  ...over,
})

describe('planMergePreview refusals', () => {
  it('refuses a note merged into itself', () => {
    const n = note()
    expect(planMergePreview(n, n)).toEqual({ ok: false, code: 'same-note' })
  })

  it('refuses a locked target or source', () => {
    expect(planMergePreview(note({ locked: true }), note({ id: 'n-src' }))).toEqual({
      ok: false,
      code: 'locked-target',
    })
    expect(planMergePreview(note(), note({ id: 'n-src', locked: true }))).toEqual({
      ok: false,
      code: 'locked-source',
    })
  })
})

describe('planMergePreview content', () => {
  it('appends the source under its own heading', () => {
    const out = planMergePreview(note(), note({ id: 'n-src', title: 'Source', body: 'src body' }))
    expect(out.ok && out.combinedText).toBe('target body\n\n## Source\n\nsrc body\n')
    expect(sourceHeading(note({ title: 'Source' }))).toBe('## Source')
  })

  it('keeps both alias lists and unions the tags', () => {
    const out = planMergePreview(
      note({ aliases: ['T'], tags: ['a', 'b'] }),
      note({ id: 'n-src', aliases: ['S', 'T'], tags: ['b', 'c'] }),
    )
    expect(out.ok && out.aliases).toEqual(['T', 'S'])
    expect(out.ok && out.tags).toEqual(['a', 'b', 'c'])
  })

  it('lists only the properties that hold different values', () => {
    const out = planMergePreview(
      note({ properties: { status: 'done', owner: 'a' } }),
      note({ id: 'n-src', properties: { status: 'draft', owner: 'a', extra: 'x' } }),
    )
    expect(out.ok && out.propertyConflicts).toEqual([
      { key: 'status', target: 'done', source: 'draft' },
    ])
  })
})

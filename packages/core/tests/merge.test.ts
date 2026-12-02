/**
 * Merge rules (spec 05.49, KNW-620 to KNW-622).
 */
import { describe, expect, it } from 'vitest'
import {
  planMergePreview,
  planSourceFate,
  rewriteLinks,
  sourceHeading,
  summarizeMerge,
} from '../src/knowledge/merge'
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

describe('rewriteLinks', () => {
  it('rewrites a plain link, an embed and a link with custom text', () => {
    const out = rewriteLinks('a [[Source]] b ![[Source]] c [[Source|my words]]', {
      from: 'Source',
      to: 'Target',
    })
    expect(out.text).toBe('a [[Target]] b ![[Target]] c [[Target|my words]]')
    expect(out.rewritten).toBe(3)
    expect(out.aliased).toBe(0)
  })

  it('keeps a heading or block anchor so the reference still lands', () => {
    const out = rewriteLinks('see [[Source#^blk1]] and [[Source#Part]]', {
      from: 'Source',
      to: 'Target',
    })
    expect(out.text).toBe('see [[Target#^blk1]] and [[Target#Part]]')
    expect(out.rewritten).toBe(2)
  })

  it('leaves a link alone and asks for an alias when the workspace differs', () => {
    const out = rewriteLinks('a [[Source]] b [[Other]]', {
      from: 'Source',
      to: 'Target',
      sameWorkspace: false,
    })
    expect(out.text).toBe('a [[Source]] b [[Other]]')
    expect(out.rewritten).toBe(0)
    expect(out.aliased).toBe(1)
    expect(out.aliasesToAdd).toEqual(['Source'])
  })

  it('matches the source title without regard to case and leaves other links be', () => {
    const out = rewriteLinks('[[source]] [[Sourcery]]', { from: 'Source', to: 'Target' })
    expect(out.text).toBe('[[Target]] [[Sourcery]]')
    expect(out.rewritten).toBe(1)
  })
})

describe('planSourceFate', () => {
  it('trashes the source by default', () => {
    expect(planSourceFate(note())).toEqual({ action: 'trash', hiddenFromSearch: false })
  })

  it('leaves a hidden redirect stub when asked', () => {
    const fate = planSourceFate(note({ title: 'Target' }), { keepStub: true })
    expect(fate).toEqual({
      action: 'stub',
      hiddenFromSearch: true,
      stubText: 'Merged into [[Target]].\n',
    })
  })
})

describe('summarizeMerge', () => {
  it('counts what moved, what clashed and what was added', () => {
    const target = note({ tags: ['a'], aliases: ['T'] })
    const source = note({ id: 'n-src', tags: ['a', 'b'], aliases: ['S'], properties: {} })
    const preview = planMergePreview(target, source)
    if (!preview.ok) throw new Error('preview refused')
    const rewrite = rewriteLinks('[[Source]] [[Source|t]] [[Elsewhere]]', {
      from: 'Source',
      to: 'Target',
    })
    expect(summarizeMerge(preview, rewrite, target)).toEqual({
      linksRewritten: 2,
      linksAliased: 0,
      propertyConflicts: 0,
      tagsAdded: 1,
      aliasesAdded: 1,
    })
  })
})

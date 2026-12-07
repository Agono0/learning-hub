/**
 * Extract and split rules (spec 05.50, KNW-630 to KNW-633).
 */
import { describe, expect, it } from 'vitest'
import {
  EXTRACT_MAX_CHARS,
  EXTRACT_TITLE_MAX,
  SPLIT_MAX_NOTES,
  applyExtract,
  extractTitle,
  inheritSplitMeta,
  planExtract,
  planSplitByHeadings,
  uniqueTitle,
} from '../src/knowledge/split'
import type { SourceMeta } from '../src/knowledge/split'

describe('extractTitle', () => {
  it('takes the first line of content', () => {
    expect(extractTitle('First line\nsecond')).toBe('First line')
    expect(extractTitle('\n\n  indented first  \nrest')).toBe('indented first')
  })

  it('cuts at 80 characters and keeps a short line whole', () => {
    expect(extractTitle('a'.repeat(EXTRACT_TITLE_MAX))).toBe('a'.repeat(EXTRACT_TITLE_MAX))
    expect(extractTitle('a'.repeat(EXTRACT_TITLE_MAX + 5))).toBe('a'.repeat(EXTRACT_TITLE_MAX))
  })

  it('returns an empty title for a blank selection', () => {
    expect(extractTitle('   \n\t\n')).toBe('')
  })
})

describe('planExtract', () => {
  const doc = 'alpha\n\nbeta gamma\n\ndelta'

  it('plans the title and body from a range', () => {
    expect(planExtract({ doc, start: 7, end: 17 })).toEqual({
      ok: true,
      title: 'beta gamma',
      body: 'beta gamma',
    })
  })

  it('refuses an empty selection', () => {
    expect(planExtract({ doc, start: 5, end: 7 })).toEqual({ ok: false, code: 'empty-selection' })
    expect(planExtract({ doc, start: 3, end: 3 })).toEqual({ ok: false, code: 'empty-selection' })
  })

  it('refuses a selection over the limit and accepts one at it', () => {
    const big = 'x'.repeat(EXTRACT_MAX_CHARS + 1)
    expect(planExtract({ doc: big, start: 0, end: big.length })).toEqual({
      ok: false,
      code: 'too-long',
    })
    const atLimit = 'y'.repeat(EXTRACT_MAX_CHARS)
    expect(planExtract({ doc: atLimit, start: 0, end: atLimit.length })).toMatchObject({ ok: true })
  })

  it('clamps a range that runs past the document', () => {
    expect(planExtract({ doc, start: 19, end: 999 })).toEqual({
      ok: true,
      title: 'delta',
      body: 'delta',
    })
  })

  it('keeps block ids inside the selection', () => {
    const withId = 'first paragraph ^blk1\nsecond ^blk2'
    expect(planExtract({ doc: withId, start: 0, end: withId.length })).toEqual({
      ok: true,
      title: 'first paragraph ^blk1',
      body: withId,
    })
  })
})

describe('applyExtract', () => {
  const doc = 'alpha\n\nbeta gamma\n\ndelta'

  it('replaces the selection with a link to the new note', () => {
    const out = applyExtract({ doc, start: 7, end: 17 }, { mode: 'link' })
    expect(out).toMatchObject({ ok: true, title: 'beta gamma', replacement: '[[beta gamma]]' })
    expect(out.ok && out.sourceText).toBe('alpha\n\n[[beta gamma]]\n\ndelta')
  })

  it('writes an embed when the person picks one', () => {
    const out = applyExtract({ doc, start: 7, end: 17 }, { mode: 'embed' })
    expect(out.ok && out.replacement).toBe('![[beta gamma]]')
  })

  it('points at a chosen target instead of the title', () => {
    const out = applyExtract({ doc, start: 7, end: 17 }, { mode: 'link', target: 'Gamma notes' })
    expect(out.ok && out.replacement).toBe('[[Gamma notes]]')
    expect(out.ok && out.title).toBe('beta gamma')
  })

  it('refuses without edit rights on the source', () => {
    expect(applyExtract({ doc, start: 7, end: 17 }, { mode: 'link', canEdit: false })).toEqual({
      ok: false,
      code: 'no-edit-rights',
    })
  })

  it('carries the extract refusals through', () => {
    expect(applyExtract({ doc, start: 5, end: 7 }, { mode: 'link' })).toEqual({
      ok: false,
      code: 'empty-selection',
    })
  })
})

describe('planSplitByHeadings', () => {
  const doc = [
    'Intro paragraph.',
    '',
    '# One',
    '',
    'first body',
    '',
    '## One child',
    'child text',
    '',
    '# Two',
    'second body',
  ].join('\n')

  it('makes one note per section at the level and keeps the preamble', () => {
    const out = planSplitByHeadings({ doc, level: 1 })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.preamble).toBe('Intro paragraph.')
    expect(out.notes.map((n) => n.title)).toEqual(['One', 'Two'])
    expect(out.notes[0].body).toBe('first body\n\n## One child\nchild text')
    expect(out.notes[1].body).toBe('second body')
  })

  it('splits a level deeper without taking the parent heading', () => {
    const out = planSplitByHeadings({ doc, level: 2 })
    expect(out.ok && out.notes.map((n) => n.title)).toEqual(['One child'])
    expect(out.ok && out.preamble).toContain('# One')
  })

  it('refuses a document with no heading at that level', () => {
    expect(planSplitByHeadings({ doc: 'just text', level: 1 })).toEqual({
      ok: false,
      code: 'no-sections',
    })
  })

  it('refuses more than 50 sections, naming the limit it refused at', () => {
    const many = Array.from({ length: SPLIT_MAX_NOTES + 1 }, (_, i) => `# n${i}\nbody`).join('\n')
    expect(planSplitByHeadings({ doc: many, level: 1 })).toEqual({
      ok: false,
      code: 'too-many-sections',
      params: { max: SPLIT_MAX_NOTES },
    })
  })

  it('does not split on a heading inside a code fence', () => {
    const fenced = '# Real\nbody\n```\n# not a heading\n```\nmore'
    const out = planSplitByHeadings({ doc: fenced, level: 1 })
    expect(out.ok && out.notes).toHaveLength(1)
    expect(out.ok && out.notes[0].body).toContain('# not a heading')
  })

  it('copies the source tags to every note', () => {
    const out = planSplitByHeadings({ doc, level: 1, tags: ['a4', 'spec'] })
    expect(out.ok && out.notes.every((n) => n.tags.join() === 'a4,spec')).toBe(true)
  })
})

describe('uniqueTitle', () => {
  it('keeps a free title and numbers a taken one', () => {
    expect(uniqueTitle('Notes', [])).toBe('Notes')
    expect(uniqueTitle('Notes', ['Notes'])).toBe('Notes 2')
    expect(uniqueTitle('Notes', ['Notes', 'Notes 2'])).toBe('Notes 3')
  })
})

describe('planSplitByHeadings titles', () => {
  it('numbers duplicate titles inside one split', () => {
    const out = planSplitByHeadings({ doc: '# Notes\na\n# Notes\nb', level: 1 })
    expect(out.ok && out.notes.map((n) => n.title)).toEqual(['Notes', 'Notes 2'])
  })

  it('avoids titles the workspace already uses', () => {
    const out = planSplitByHeadings({
      doc: '# Notes\na\n# Other\nb',
      level: 1,
      existingTitles: ['Notes', 'Notes 2'],
    })
    expect(out.ok && out.notes.map((n) => n.title)).toEqual(['Notes 3', 'Other'])
  })

  it('leaves a heading with no text as body rather than making an untitled note', () => {
    const out = planSplitByHeadings({ doc: '# Real\nbody\n# \nmore', level: 1 })
    expect(out.ok && out.notes.map((n) => n.title)).toEqual(['Real'])
    expect(out.ok && out.notes[0].body).toBe('body\n# \nmore')
  })
})

describe('inheritSplitMeta', () => {
  const source: SourceMeta = {
    noteId: 'note-1',
    spaceId: 'space-9',
    visibility: 'invite',
    tags: ['a4', 'spec'],
    aliases: ['Old name'],
    properties: { status: 'draft', owner: 'someone else' },
  }

  it('inherits space and visibility and copies the tags', () => {
    const meta = inheritSplitMeta(source, { owner: 'ahmed', now: '2026-12-02T00:00:00Z' })
    expect(meta.spaceId).toBe('space-9')
    expect(meta.visibility).toBe('invite')
    expect(meta.tags).toEqual(['a4', 'spec'])
  })

  it('leaves aliases behind', () => {
    expect(inheritSplitMeta(source, { owner: 'ahmed', now: 'x' }).aliases).toEqual([])
  })

  it('copies only the custom properties that were chosen', () => {
    expect(inheritSplitMeta(source, { owner: 'ahmed', now: 'x' }).properties).toEqual({})
    expect(
      inheritSplitMeta(source, { owner: 'ahmed', now: 'x', copyProperties: ['status', 'missing'] })
        .properties,
    ).toEqual({ status: 'draft' })
  })

  it('sets the splitter as owner, created now, and the source link', () => {
    const meta = inheritSplitMeta(source, { owner: 'ahmed', now: '2026-12-02T00:00:00Z' })
    expect(meta.owner).toBe('ahmed')
    expect(meta.createdAt).toBe('2026-12-02T00:00:00Z')
    expect(meta.extractedFrom).toBe('note-1')
  })
})

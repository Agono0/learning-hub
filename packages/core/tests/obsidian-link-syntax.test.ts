import { describe, expect, it } from 'vitest'
import { OBJECT_CHAR, type Run } from '../src/blocks/text'

import { markdownToRuns, runsToMarkdown, wikilinkTarget } from '../src/blocks/markdown-inline'
import { parseStoredRuns } from '../src/blocks/runs-validate'


// OLG-001 acceptance and rules 1, 2, 4, 5, 6 and 7 (the round trip test lives in obsidian-links.test.ts).
const BLOCK = '01ARZ3NDEKTSV4RRFFQ69G5FAV'

function refOf(src: string) {
  const runs = markdownToRuns(src)
  return runs.find((r) => r.ref)?.ref
}

function refRun(ref: Run['ref']): string {
  return runsToMarkdown([{ t: OBJECT_CHAR, ref }])
}

describe('OLG-001 wikilink syntax', () => {
  it('parses a block id with an alias and no heading, and writes it back unchanged', () => {
    const src = `[[Plan#^${BLOCK}|see]]`
    expect(refOf(src)).toEqual({ kind: 'page', title: 'Plan', blockId: BLOCK, alias: 'see' })
    expect(runsToMarkdown(markdownToRuns(src))).toBe(src)
  })

  it('reads a short caret fragment as heading text, not a block id', () => {
    const src = '[[Plan#^SHORT]]'
    expect(refOf(src)).toEqual({ kind: 'page', title: 'Plan', heading: '^SHORT' })
    expect(runsToMarkdown(markdownToRuns(src))).toBe(src)
  })

  it('keeps a caret fragment of the wrong length as heading text (rule 2)', () => {
    for (const frag of [BLOCK.slice(1), `${BLOCK}0`, `${BLOCK}`.slice(0, 25)]) {
      const ref = refOf(`[[Plan#^${frag}]]`)
      expect(ref).toEqual({ kind: 'page', title: 'Plan', heading: `^${frag}` })
      expect(ref).not.toHaveProperty('blockId')
    }
  })

  it('treats a 26 character fragment with a letter outside Crockford base32 as heading text (rule 2)', () => {
    // Crockford base32 leaves out I, L, O and U.
    for (const bad of ['I', 'L', 'O', 'U']) {
      const frag = `^${BLOCK.slice(0, 25)}${bad}`
      expect(refOf(`[[Plan#${frag}]]`)).toEqual({ kind: 'page', title: 'Plan', heading: frag })
    }
  })

  it('accepts a lower-case block id and stores it upper-cased (rule 2)', () => {
    const ref = refOf(`[[Plan#^${BLOCK.toLowerCase()}]]`)
    expect(ref).toEqual({ kind: 'page', title: 'Plan', blockId: BLOCK })
    // The written form is the upper-case id, so it is not byte-identical to the source.
    expect(runsToMarkdown(markdownToRuns(`[[Plan#^${BLOCK.toLowerCase()}]]`))).toBe(
      `[[Plan#^${BLOCK}]]`,
    )
  })

  it('drops an empty alias (rule 1)', () => {
    const ref = refOf('[[Plan|]]')
    expect(ref).toEqual({ kind: 'page', title: 'Plan' })
    expect(ref).not.toHaveProperty('alias')
  })

  it('splits at the first hash for the title and keeps later hashes in the heading (rule 1)', () => {
    const src = '[[A#B#C]]'
    expect(refOf(src)).toEqual({ kind: 'page', title: 'A', heading: 'B#C' })
    expect(runsToMarkdown(markdownToRuns(src))).toBe(src)
  })

  it('splits at the first bar, so a later bar stays inside the alias (rule 1)', () => {
    expect(refOf('[[A|B|C]]')).toEqual({ kind: 'page', title: 'A', alias: 'B|C' })
  })

  it('reads an embed with a block id and an alias as an embed page ref (rule 3)', () => {
    expect(refOf(`![[Plan#^${BLOCK}|x]]`)).toEqual({
      kind: 'page',
      title: 'Plan',
      blockId: BLOCK,
      alias: 'x',
      embed: true,
    })
    expect(refOf('![[Plan]]')).toEqual({ kind: 'page', title: 'Plan', embed: true })
    expect(refOf('[[Plan]]')).not.toHaveProperty('embed')
  })

  it('keeps an embed with an alias on the same write path (rule 6)', () => {
    expect(runsToMarkdown(markdownToRuns('![[Plan|x]]'))).toBe('![[Plan|x]]')
  })

  it('leaves a link with a line break inside as literal text (rule 4)', () => {
    const src = '[[Plan\nNext]]'
    const runs = markdownToRuns(src)
    expect(runs.some((r) => r.ref)).toBe(false)
    expect(runs.map((r) => r.t).join('')).toBe(src)
  })

  it('leaves an unclosed link as literal text (rule 4)', () => {
    const src = 'see [[Plan and more'
    const runs = markdownToRuns(src)
    expect(runs.some((r) => r.ref)).toBe(false)
    expect(runs.map((r) => r.t).join('')).toBe(src)
  })
})

describe('OLG-001 write rules', () => {
  it('writes no wikilink for a title that holds a hash (rule 5)', () => {
    const ref = { kind: 'page' as const, title: 'C# notes' }
    expect(wikilinkTarget(ref)).toBeNull()
    const out = refRun(ref)
    expect(out.startsWith('<!--lh:ref ')).toBe(true)
    expect(out).not.toContain('[[')
  })

  it('writes no wikilink for a title that starts with a caret (rule 5)', () => {
    expect(wikilinkTarget({ title: '^Plan' })).toBeNull()
  })

  it('writes no wikilink when the title, alias or heading holds a bar, bracket, backslash or line break (rule 5)', () => {
    for (const ref of [
      { kind: 'page' as const, title: 'A|B' },
      { kind: 'page' as const, title: 'A', alias: 'x|y' },
      { kind: 'page' as const, title: 'A', heading: 'x]y' },
      { kind: 'page' as const, title: 'A[x' },
      { kind: 'page' as const, title: 'A\\x' },
      { kind: 'page' as const, title: 'A', heading: 'x\ny' },
    ]) {
      expect(wikilinkTarget(ref)).toBeNull()
      expect(refRun(ref).startsWith('<!--lh:ref ')).toBe(true)
    }
  })

  it('writes no wikilink when a heading and a block id are both set (rule 5)', () => {
    expect(wikilinkTarget({ title: 'Plan', heading: 'Intro', blockId: BLOCK })).toBeNull()
    expect(refRun({ kind: 'page', title: 'Plan', heading: 'Intro', blockId: BLOCK })).toMatch(
      /^<!--lh:ref /,
    )
  })

  it('writes no wikilink when the title is empty and there is no fragment (rule 5)', () => {
    expect(wikilinkTarget({ title: '' })).toBeNull()
    expect(wikilinkTarget({})).toBeNull()
    expect(refRun({ kind: 'page', title: '' })).toMatch(/^<!--lh:ref /)
  })

  it('writes a same-page heading link when the title is empty but a heading is set', () => {
    expect(wikilinkTarget({ title: '', heading: 'Intro' })).toBe('#Intro')
    expect(runsToMarkdown(markdownToRuns('[[#Intro]]'))).toBe('[[#Intro]]')
  })

  it('writes a ref bound to a page id through the other branch (rule 6)', () => {
    const out = refRun({ kind: 'page', pageId: BLOCK, title: 'Plan' })
    expect(out.startsWith('<!--lh:ref ')).toBe(true)
    expect(out).not.toContain('[[')
  })

  it('writes a title with a block id as Title#^ID', () => {
    expect(wikilinkTarget({ title: 'Plan', blockId: BLOCK })).toBe(`Plan#^${BLOCK}`)
  })
})

describe('OLG-001 ref rules', () => {
  // These rules lived in the zod half of the schema, which no production code read. `parseStoredRuns`
  // is the door that actually runs on a stored row, and it holds the same rules.
  const runWith = (ref: unknown) => parseStoredRuns([{ t: OBJECT_CHAR, ref }]) !== null

  it('accepts embed only as the literal true (rule 7)', () => {
    expect(runWith({ kind: 'page', title: 'Plan', embed: true })).toBe(true)
    expect(runWith({ kind: 'page', title: 'Plan', embed: false })).toBe(false)
    expect(runWith({ kind: 'page', title: 'Plan', embed: 'true' })).toBe(false)
  })

  it('accepts heading and blockId as strings (rule 7)', () => {
    expect(runWith({ kind: 'page', title: 'Plan', heading: 'Intro', blockId: BLOCK })).toBe(true)
    expect(runWith({ kind: 'page', title: 'Plan', heading: 3 })).toBe(false)
    expect(runWith({ kind: 'page', title: 'Plan', blockId: 3 })).toBe(false)
  })
})

/** Obsidian-only syntax is rewritten for the one Markdown reader, and code is left alone. */
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { normalizeObsidianSyntax } from '../src/vault/syntax'
import { planVaultImport } from '../src/vault/index'

describe('normalizeObsidianSyntax', () => {
  it('turns ==x== into a highlight span', () => {
    expect(normalizeObsidianSyntax('a ==b c== d')).toBe(
      `a <span data-lh='{"bg":"yellow"}'>b c</span> d`,
    )
  })
  it('does not treat a lone == or a == b as a highlight', () => {
    expect(normalizeObsidianSyntax('x == y and a == b')).toBe('x == y and a == b')
  })
  it('maps callout aliases and drops the fold marker', () => {
    expect(normalizeObsidianSyntax('> [!faq]- Why\n> because')).toBe('> [!question] Why\n> because')
    expect(normalizeObsidianSyntax('> [!BUG]+')).toBe('> [!danger]')
    expect(normalizeObsidianSyntax('> [!weird] T')).toBe('> [!note] T')
    expect(normalizeObsidianSyntax('> > [!tip] nested')).toBe('> > [!tip] nested')
  })
  it('drops trailing block ids and id-only lines', () => {
    expect(normalizeObsidianSyntax('Some text ^abc-123')).toBe('Some text')
    expect(normalizeObsidianSyntax('para\n\n^id9\n')).toBe('para\n\n\n')
    expect(normalizeObsidianSyntax('2^3 is eight')).toBe('2^3 is eight')
  })
  it('leaves code alone', () => {
    const t = '`==x== ^a`\n\n```\n> [!faq]\n==y== ^b\n```'
    expect(normalizeObsidianSyntax(t)).toBe(t)
  })
  it('returns plain text unchanged', () => {
    expect(normalizeObsidianSyntax('nothing here')).toBe('nothing here')
  })
})

describe('import applies it', () => {
  it('keeps a highlight, a mapped callout, and no block id on the page', () => {
    const plan = planVaultImport(
      zipSync({ 'A.md': strToU8('> [!faq]- Why\n> body\n\nSee ==this== ^ref1\n') }),
    )
    const json = JSON.stringify(plan.pages[0])
    expect(json).toContain('question')
    expect(json).toContain('yellow')
    expect(json).not.toContain('ref1')
  })
})

describe('Markdown-style note links', () => {
  const body = (md: string, extra: Record<string, string> = {}) => {
    const plan = planVaultImport(
      zipSync({
        'A.md': strToU8(md),
        'Folder/B Note.md': strToU8('# B\n'),
        ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, strToU8(v)])),
      }),
    )
    return plan.pages.find((p) => p.title === 'A')!.markdown
  }
  it('turns a link to a note in the archive into a page link with the same words', () => {
    expect(body('See [the note](Folder/B%20Note.md) now')).toContain('[[B Note|the note]]')
  })
  it('keeps a heading anchor as the shown text of the link', () => {
    expect(body('[sec](Folder/B%20Note.md#Head)')).toContain('[[B Note|sec]]')
  })
  it('leaves web links, missing notes, images and code alone', () => {
    const md =
      '[w](https://x.com/a.md) [m](Missing.md) ![i](Folder/B%20Note.md) `[c](Folder/B%20Note.md)`'
    expect(body(md)).toBe(md)
  })
})

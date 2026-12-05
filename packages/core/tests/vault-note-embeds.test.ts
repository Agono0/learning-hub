/** `![[Note]]` copies the note text in as a quote callout; sections and blocks are cut out. */
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { planVaultImport, quoteEmbed, sliceForEmbed } from '../src/vault/index'

const SRC = [
  '# Top',
  'intro line',
  '',
  '## Part A',
  'a text',
  '### Deep',
  'deep text',
  '',
  '## Part B',
  'b text ^bid',
  '',
  'loose para',
  '^lid',
].join('\n')

describe('sliceForEmbed', () => {
  it('takes the whole note without an anchor', () => {
    expect(sliceForEmbed(SRC, undefined)).toBe(SRC)
  })
  it('takes a section up to the next heading of the same or a higher level', () => {
    expect(sliceForEmbed(SRC, 'Part A')).toBe('## Part A\na text\n### Deep\ndeep text')
    expect(sliceForEmbed(SRC, 'part b')).toContain('b text ^bid')
  })
  it('takes a block by its id, with the id removed', () => {
    expect(sliceForEmbed(SRC, '^bid')).toBe('b text')
  })
  it('takes the block above an id on its own line', () => {
    expect(sliceForEmbed(SRC, '^lid')).toBe('loose para')
  })
  it('gives null for a missing heading, block, or empty note', () => {
    expect(sliceForEmbed(SRC, 'Nope')).toBeNull()
    expect(sliceForEmbed(SRC, '^zzz')).toBeNull()
    expect(sliceForEmbed('  \n', undefined)).toBeNull()
  })
  it('ignores headings inside code', () => {
    expect(sliceForEmbed('```\n## Part A\n```\n', 'Part A')).toBeNull()
  })
})

describe('quoteEmbed', () => {
  it('writes a quote callout and does not expand nested embeds', () => {
    expect(quoteEmbed('[[T]]', 'one\n\n![[Other]]')).toBe('> [!quote] [[T]]\n> one\n>\n> [[Other]]')
  })
})

describe('import', () => {
  const plan = (md: string) =>
    planVaultImport(
      zipSync({ 'A.md': strToU8(md), 'Src.md': strToU8(SRC), 'Self.md': strToU8('x') }),
    )
  const body = (md: string) => plan(md).pages.find((p) => p.title === 'A')!.markdown
  it('copies the whole embedded note in as a quote with a source link', () => {
    const out = body('before\n\n![[Src]]\n\nafter')
    expect(out).toContain('[!quote] [[Src]]')
    expect(out).toContain('intro line')
    expect(out).toContain('before')
    expect(out).toContain('after')
  })
  it('copies only the asked section', () => {
    const out = body('![[Src#Part B]]')
    expect(out).toContain('b text')
    expect(out).not.toContain('a text')
  })
  it('keeps an embed that cannot be cut as a link', () => {
    expect(body('![[Src#Missing]]')).toContain('[[Src]]')
    expect(body('![[Src#Missing]]')).not.toContain('intro line')
  })
  it('does not copy an inline embed or an embed in code', () => {
    const out = body('text ![[Src]] more\n\n```\n![[Src]]\n```')
    expect(out).not.toContain('intro line')
    expect(out).toContain('![[Src]]')
  })
  it('does not loop when two notes embed each other', () => {
    const p = planVaultImport(
      zipSync({ 'A.md': strToU8('![[B]]\nA words'), 'B.md': strToU8('![[A]]\nB words') }),
    )
    const a = p.pages.find((x) => x.title === 'A')!.markdown
    expect(a).toContain('B words')
    expect(a).toContain('[[A]]')
  })
})

describe('copied text keeps its links working', () => {
  it('makes relative images and note links of the source absolute', () => {
    const png = new Uint8Array([137, 80, 78, 71, 1])
    const plan = planVaultImport(
      zipSync({
        'Home.md': strToU8('![[Notes/Src]]\n'),
        'Notes/Src.md': strToU8('![pic](../img/p.png) and [b](Other.md)\n'),
        'Notes/Other.md': strToU8('o\n'),
        'img/p.png': png,
      }),
    )
    const home = plan.pages.find((p) => p.title === 'Home')!.markdown
    expect(home).toContain(`lh-file:${plan.files[0]!.id}`)
    expect(home).toContain('[[Other|b]]')
    expect(plan.links.missingEmbeds).toBe(0)
  })
})

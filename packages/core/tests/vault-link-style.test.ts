/** Export link style: standard Markdown links instead of wikilinks, and they import back. */
import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import {
  buildVaultArchive,
  planVaultImport,
  wikilinksToMarkdownLinks,
  type VaultExportPage,
} from '../src/vault/index'

const ID = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`.slice(0, 26)
function page(n: number, title: string, parent: number | null, markdown: string): VaultExportPage {
  return {
    id: ID(n),
    parentId: parent === null ? null : ID(parent),
    title,
    icon: null,
    kind: 'doc',
    locked: false,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_100_000,
    position: String(n).padStart(3, '0'),
    markdown,
    properties: {},
    aliases: [],
  }
}
const targets = {
  pagePaths: ['Root.md', 'Root/Big Note.md', 'Root/Twin.md', 'Other/Twin.md'],
  filePaths: ['attachments/a b.png'],
}

describe('wikilinksToMarkdownLinks', () => {
  it('writes a note link with its words and an encoded path', () => {
    expect(wikilinksToMarkdownLinks('[[Big Note|the note]]', targets)).toBe(
      '[the note](Root/Big%20Note.md)',
    )
  })
  it('uses the title as the words when there is no alias, and keeps a heading', () => {
    expect(wikilinksToMarkdownLinks('[[Big Note#Part two]]', targets)).toBe(
      '[Big Note](Root/Big%20Note.md#Part%20two)',
    )
  })
  it('resolves a path link and leaves an ambiguous title as a wikilink', () => {
    expect(wikilinksToMarkdownLinks('[[Other/Twin|x]] [[Twin]]', targets)).toBe(
      '[x](Other/Twin.md) [[Twin]]',
    )
  })
  it('writes an embed as an image link', () => {
    expect(wikilinksToMarkdownLinks('![[attachments/a b.png]]', targets)).toBe(
      '![a b.png](attachments/a%20b.png)',
    )
  })
  it('leaves unknown targets, heading-only links, block links and code alone', () => {
    const md = '[[Nope]] [[#Here]] `[[Big Note]]`\n\n```\n[[Big Note]]\n```'
    expect(wikilinksToMarkdownLinks(md, targets)).toBe(md)
  })
  it('drops a block anchor but keeps the link', () => {
    expect(wikilinksToMarkdownLinks('[[Big Note#^abc]]', targets)).toBe(
      '[Big Note](Root/Big%20Note.md)',
    )
  })
})

describe('export with markdown links', () => {
  const pages = [
    page(1, 'Root', null, 'See [[Big Note|big]] now\n'),
    page(2, 'Big Note', 1, 'Back to [[Root]]\n'),
  ]
  const now = new Date('2026-11-30T00:00:00Z')
  const build = (linkStyle?: 'markdown' | 'wikilink') =>
    buildVaultArchive({
      workspaceName: 'W',
      pages,
      files: [],
      canvases: [],
      now,
      ...(linkStyle ? { linkStyle } : {}),
    })
  it('keeps wikilinks by default', () => {
    expect(strFromU8(unzipSync(build().bytes)['Root.md']!)).toContain('[[Big Note|big]]')
  })
  it('writes standard links when asked, and they resolve on import', () => {
    const zip = unzipSync(build('markdown').bytes)
    const root = strFromU8(zip['Root.md']!)
    expect(root).toContain('[big](Root/Big%20Note.md)')
    expect(root).not.toContain('[[')
    const plan = planVaultImport(build('markdown').bytes)
    const text = JSON.stringify(plan.pages.find((p) => p.title === 'Root')!.markdown)
    expect(text).toContain('[[Big Note|big]]')
  })
})

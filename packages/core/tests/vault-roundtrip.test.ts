/** Vault export, import planning and the round trip between them. */
import { describe, expect, it } from 'vitest'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import {
  buildVaultArchive,
  planVaultImport,
  summarizePlan,
  unresolvedLinks,
  VaultReadError,
  type VaultExportPage,
} from '../src/vault/index'
import { defaultRegistry, importMarkdown } from '../src/blocks/index'

const ID = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`.slice(0, 26)
const now = new Date('2026-11-30T00:00:00Z')
function page(
  n: number,
  title: string,
  parent: number | null,
  markdown: string,
  extra: Partial<VaultExportPage> = {},
): VaultExportPage {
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
    ...extra,
  }
}
const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3])
const FILE = {
  id: 'FILE000000000000000000001A',
  name: 'diagram.png',
  mime: 'image/png',
  bytes: png,
}

function sampleExport() {
  return buildVaultArchive({
    workspaceName: 'Study / Notes',
    now,
    pages: [
      page(1, 'Projects', null, 'Top level, see [[Alpha]].\n', {
        icon: '📁',
        aliases: ['Work'],
        properties: { status: 'active', tags: ['a', 'b'] },
      }),
      page(2, 'Alpha', 1, 'Child with ![](lh-file:' + FILE.id + ')\n'),
      page(3, 'Ideas: "raw"', null, 'Back to [[Projects]]\n', { locked: true, kind: 'template' }),
    ],
    files: [FILE],
    canvases: [
      {
        id: 'C1',
        title: 'Map',
        doc: {
          nodes: [
            { id: 'n1', type: 'page', pageId: ID(2), x: 0, y: 0, width: 400, height: 300 },
            { id: 'n2', type: 'file', fileId: FILE.id, x: 500, y: 0, width: 200, height: 200 },
            { id: 'n3', type: 'text', text: 'note', x: 0, y: 400, width: 200, height: 60 },
          ],
          edges: [{ id: 'e1', fromNode: 'n1', toNode: 'n3' }],
        },
      },
    ],
  })
}

describe('buildVaultArchive', () => {
  it('writes the folder layout, frontmatter, attachments, canvas and manifest', () => {
    const out = sampleExport()
    const files = unzipSync(out.bytes)
    expect(Object.keys(files).sort()).toEqual([
      '.obsidian/app.json',
      'Ideas raw.md',
      'Projects.md',
      'Projects/Alpha.md',
      'attachments/diagram.png',
      'canvases/Map.canvas',
      'lh-vault.json',
    ])
    const projects = strFromU8(files['Projects.md']!)
    expect(projects).toContain(`lh-id: ${ID(1)}`)
    expect(projects).toContain('aliases: [Work]')
    expect(projects).toContain('status: active')
    expect(projects).toContain('tags: [a, b]')
    expect(projects).toContain('Top level, see [[Alpha]].')
    const alpha = strFromU8(files['Projects/Alpha.md']!)
    expect(alpha).not.toContain('title:')
    const ideas = strFromU8(files['Ideas raw.md']!)
    expect(ideas).toContain('title: "Ideas: \\"raw\\""')
    expect(ideas).toContain('lh-kind: template')
    expect(ideas).toContain('lh-locked: true')
    expect(Array.from(files['attachments/diagram.png']!)).toEqual(Array.from(png))
    expect(out.manifest.counts).toEqual({ pages: 3, files: 1, canvases: 1 })
    const canvas = JSON.parse(strFromU8(files['canvases/Map.canvas']!))
    expect(canvas.nodes[0]).toMatchObject({ type: 'file', file: 'Projects/Alpha.md' })
    expect(canvas.nodes[1]).toMatchObject({ type: 'file', file: 'attachments/diagram.png' })
    expect(out.fileName).toBe('Study Notes vault.zip')
  })
  it('is reproducible', () => {
    expect(Array.from(sampleExport().bytes)).toEqual(Array.from(sampleExport().bytes))
  })
  it('rewrites block images and mentions through the body writer', () => {
    const blocks = importMarkdown(
      defaultRegistry,
      'See [[Same]]\n\n![](lh-file:' + FILE.id + ')\n\n![Caption](lh-file:' + FILE.id + ')\n',
      {
        pageId: ID(1),
        newId: (() => {
          let i = 0
          return () => `B${++i}`.padEnd(26, '0')
        })(),
      },
    ).blocks.map((b) =>
      b.text.some((r) => r.ref)
        ? {
            ...b,
            text: b.text.map((r) => (r.ref ? { ...r, ref: { ...r.ref, pageId: ID(2) } } : r)),
          }
        : b,
    )
    const out = buildVaultArchive({
      workspaceName: 'W',
      now,
      pages: [page(1, 'One', null, ''), page(2, 'Same', null, ''), page(3, 'Same', null, '')],
      blocks: new Map([[ID(1), blocks]]),
      files: [FILE],
      canvases: [],
    })
    const one = strFromU8(unzipSync(out.bytes)['One.md']!)
    // Two pages are called "Same", so the link carries the path to stay unambiguous.
    expect(one).toContain('[[Same|Same]]')
    expect(one).toContain('![[attachments/diagram.png]]')
    expect(one).toContain('![Caption](attachments/diagram.png)')
  })
})

describe('planVaultImport round trip', () => {
  it('restores pages, ids, tree, links, attachments and canvases', () => {
    const plan = planVaultImport(sampleExport().bytes)
    const real = plan.pages.filter((p) => !p.placeholder)
    expect(real.map((p) => p.title).sort()).toEqual(['Alpha', 'Ideas: "raw"', 'Projects'])
    const byTitle = new Map(real.map((p) => [p.title, p]))
    expect(byTitle.get('Projects')).toMatchObject({
      id: ID(1),
      parentId: null,
      icon: '📁',
      aliases: ['Work'],
      properties: { status: 'active', tags: 'a, b' },
    })
    expect(byTitle.get('Alpha')).toMatchObject({ id: ID(2), parentId: ID(1) })
    expect(byTitle.get('Ideas: "raw"')).toMatchObject({
      locked: true,
      kind: 'template',
      createdAt: 1_700_000_000_000,
    })
    expect(byTitle.get('Projects')!.markdown).toContain('[[Alpha]]')
    expect(plan.files).toHaveLength(1)
    const file = plan.files[0]!
    expect(file).toMatchObject({ name: 'diagram.png', mime: 'image/png', referenced: true })
    expect(byTitle.get('Alpha')!.markdown).toContain(`![diagram.png](lh-file:${file.id})`)
    expect(plan.canvases).toHaveLength(1)
    expect(plan.canvases[0]!.doc.nodes.map((n) => n.type)).toEqual(['page', 'file', 'text'])
    expect(plan.canvases[0]!.doc.nodes[0]).toMatchObject({ pageId: ID(2) })
    expect(summarizePlan(plan)).toMatchObject({ pages: 3, create: 3, files: 1, canvases: 1 })
    expect(plan.pages.indexOf(byTitle.get('Projects')!)).toBeLessThan(
      plan.pages.indexOf(byTitle.get('Alpha')!),
    )
  })
  it('skips, overwrites or copies pages that already exist', () => {
    const existing = new Set([ID(1)])
    const skip = planVaultImport(sampleExport().bytes, { existingPageIds: existing })
    expect(skip.pages.find((p) => p.id === ID(1))!.action).toBe('skip')
    const over = planVaultImport(sampleExport().bytes, {
      existingPageIds: existing,
      onExisting: 'overwrite',
    })
    expect(over.pages.find((p) => p.id === ID(1))!.action).toBe('overwrite')
    const copy = planVaultImport(sampleExport().bytes, {
      existingPageIds: existing,
      onExisting: 'copy',
    })
    expect(copy.pages.find((p) => p.title === 'Projects')!.id).not.toBe(ID(1))
    expect(copy.pages.every((p) => p.action === 'create')).toBe(true)
  })
  it('has a fingerprint that follows the options and the content', () => {
    const a = planVaultImport(sampleExport().bytes).fingerprint
    expect(planVaultImport(sampleExport().bytes).fingerprint).toBe(a)
    expect(planVaultImport(sampleExport().bytes, { onExisting: 'copy' }).fingerprint).not.toBe(a)
  })
})

function zip(files: Record<string, string | Uint8Array>) {
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([k, v]) => [k, typeof v === 'string' ? strToU8(v) : v]),
    ),
  )
}

describe('planVaultImport with a foreign Obsidian vault', () => {
  const vault = zip({
    'MyVault/Home.md':
      '---\ntags: [x]\naliases: [Start, Index]\n---\n# Home\n[[Notes/Daily#Top]] and [[start]] and [[Nope]] and `[[code]]`\n![[pic one.png|200]]\n![[Notes/Daily]]\n![[gone.png]]\n',
    'MyVault/Notes/Daily.md': 'Daily\n![alt text](../img/pic%20one.png)\n[[Home|back]]\n',
    'MyVault/Notes/Deep/Leaf.md': 'leaf\n',
    'MyVault/img/pic one.png': png,
    'MyVault/Board.canvas': JSON.stringify({
      nodes: [
        { id: 'a', type: 'file', file: 'Notes/Daily.md', x: 0, y: 0, width: 100, height: 100 },
        { id: 'b', type: 'file', file: 'missing.md', x: 0, y: 0, width: 100, height: 100 },
      ],
      edges: [],
    }),
    'MyVault/.obsidian/workspace.json': '{}',
    'MyVault/.trash/old.md': 'trash',
    'MyVault/.hidden.md': 'hidden',
    '__MACOSX/x': 'junk',
  })
  it('strips the top folder, ignores config, and builds the tree with placeholders', () => {
    const plan = planVaultImport(vault)
    const paths = plan.pages
      .filter((p) => !p.placeholder)
      .map((p) => p.path)
      .sort()
    expect(paths).toEqual(['Home.md', 'Notes/Daily.md', 'Notes/Deep/Leaf.md'])
    const notes = plan.pages.find((p) => p.placeholder && p.title === 'Notes')!
    const deep = plan.pages.find((p) => p.placeholder && p.title === 'Deep')!
    expect(deep.parentId).toBe(notes.id)
    expect(plan.pages.find((p) => p.path === 'Notes/Deep/Leaf.md')!.parentId).toBe(deep.id)
    expect(plan.pages.find((p) => p.path === 'Notes/Daily.md')!.parentId).toBe(notes.id)
    expect(plan.pages.find((p) => p.path === 'Home.md')!.parentId).toBeNull()
  })
  it('resolves links by path, alias and shortest name, and degrades the rest', () => {
    const plan = planVaultImport(vault)
    const home = plan.pages.find((p) => p.path === 'Home.md')!
    expect(home.aliases).toEqual(['Start', 'Index'])
    expect(home.properties).toEqual({ tags: 'x' })
    expect(home.markdown).toContain('[[Daily|Daily > Top]]')
    expect(home.markdown).toContain('[[Home|start]]')
    expect(home.markdown).toContain('[[Nope]]')
    expect(home.markdown).toContain('`[[code]]`')
    const file = plan.files[0]!
    expect(home.markdown).toContain(`![pic one.png](lh-file:${file.id})`)
    expect(home.markdown).toContain('[[Daily]]')
    expect(home.markdown).toContain('![[gone.png]]')
    const daily = plan.pages.find((p) => p.path === 'Notes/Daily.md')!
    expect(daily.markdown).toContain(`![alt text](lh-file:${file.id})`)
    expect(plan.links).toMatchObject({ unresolved: 1, missingEmbeds: 1 })
    expect(plan.issues.some((i) => /gone\.png/.test(i.message))).toBe(true)
    expect(unresolvedLinks(plan).map((l) => l.target)).toEqual(['Nope'])
  })
  it('resolves canvas file cards and keeps unknown ones', () => {
    const plan = planVaultImport(vault)
    const canvas = plan.canvases[0]!
    expect(canvas.title).toBe('Board')
    expect(canvas.doc.nodes[0]).toMatchObject({
      type: 'page',
      pageId: plan.pages.find((p) => p.path === 'Notes/Daily.md')!.id,
    })
    expect(canvas.doc.nodes[1]).toMatchObject({ type: 'unresolved', path: 'missing.md' })
  })
  it('lets a new top level page hang under a chosen parent', () => {
    const plan = planVaultImport(vault, { parentId: ID(9) })
    expect(plan.pages.find((p) => p.path === 'Home.md')!.parentId).toBe(ID(9))
  })
  it('writes mentions that the block reader turns into page links', () => {
    const plan = planVaultImport(vault)
    const home = plan.pages.find((p) => p.path === 'Home.md')!
    const blocks = importMarkdown(defaultRegistry, home.markdown, {
      pageId: home.id,
      newId: () => 'X'.repeat(26),
    }).blocks
    const refs = blocks.flatMap((b) => b.text).filter((r) => r.ref?.kind === 'page')
    expect(refs.length).toBeGreaterThanOrEqual(3)
  })
  it('points duplicate titles at their page by id', () => {
    const plan = planVaultImport(
      zip({ 'a/Same.md': 'one', 'b/Same.md': 'two', 'c.md': 'x [[b/Same]]' }),
    )
    const c = plan.pages.find((p) => p.path === 'c.md')!
    const target = plan.pages.find((p) => p.path === 'b/Same.md')!
    expect(c.markdown).toContain(`"pageId":"${target.id}"`)
  })
})

describe('planVaultImport safety', () => {
  it('rejects things that are not zips', () => {
    expect(() => planVaultImport(strToU8('not a zip at all, definitely not'))).toThrow(
      VaultReadError,
    )
  })
  it('enforces the limits', () => {
    const bytes = zip({ 'a.md': 'x'.repeat(5000) })
    expect(() =>
      planVaultImport(bytes, {
        limits: { maxInputBytes: 1e6, maxEntryBytes: 100, maxEntries: 10, maxTotalBytes: 1e6 },
      }),
    ).toThrow(VaultReadError)
  })
  it('skips oversized attachments and oversized pages', () => {
    const plan = planVaultImport(
      zip({
        'big.bin': new Uint8Array(13 * 1024 * 1024),
        'ok.md': 'x',
        'long.md': 'y'.repeat(500_001),
      }),
    )
    expect(plan.files).toHaveLength(0)
    expect(plan.skipped.map((s) => s.path).sort()).toEqual(['big.bin', 'long.md'])
  })
  it('reports unreadable frontmatter and keeps the page', () => {
    const plan = planVaultImport(zip({ 'a.md': '---\nkey: [unclosed\n---\nbody' }))
    expect(plan.pages).toHaveLength(1)
    expect(plan.issues.some((i) => /Frontmatter/.test(i.message))).toBe(true)
  })
  it('ignores a repeated lh-id', () => {
    const fm = `---\nlh-id: ${ID(5)}\n---\n`
    const plan = planVaultImport(zip({ 'a.md': fm + 'a', 'b.md': fm + 'b' }))
    expect(new Set(plan.pages.map((p) => p.id)).size).toBe(2)
  })
  it('never keeps reserved frontmatter keys as properties', () => {
    const plan = planVaultImport(
      zip({ 'a.md': '---\nlh-id: nope\nicon: x\ncreated: 2020-01-01\ncolor: red\n---\n' }),
    )
    expect(plan.pages[0]!.properties).toEqual({ color: 'red' })
  })
})

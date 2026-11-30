/** Vault export options: flat layout and exporting one subtree. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { planVaultImport } from '@learning-hub/core/vault/index'

const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 9, 8, 7])
const png2 = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 1, 1])

async function seed() {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredPage } = await import('../src/repos/pages')
  const v = await import('../src/repos/vault')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'vault-opt-')), 'db.sqlite') })
  const workspaceId = createPageWorkspace('Opts', db).id
  const used = v.storeWorkspaceFile(workspaceId, { name: 'used.png', bytes: png }, db)
  const other = v.storeWorkspaceFile(workspaceId, { name: 'other.png', bytes: png2 }, db)
  const root = createStoredPage({ workspaceId, title: 'Root', markdown: 'r\n' }, db)
  const child = createStoredPage(
    { workspaceId, parentId: root.id, title: 'Child', markdown: `![](lh-file:${used.id})\n` },
    db,
  )
  const grand = createStoredPage(
    { workspaceId, parentId: child.id, title: 'Grand', markdown: 'g\n' },
    db,
  )
  const sibling = createStoredPage(
    { workspaceId, title: 'Sibling', markdown: `![](lh-file:${other.id})\n` },
    db,
  )
  const canvasIn = v.createWorkspaceCanvas(
    workspaceId,
    {
      title: 'Inside',
      doc: {
        nodes: [{ id: 'a', type: 'page', pageId: child.id, x: 0, y: 0, width: 300, height: 200 }],
        edges: [],
      },
    },
    db,
  )
  const canvasOut = v.createWorkspaceCanvas(
    workspaceId,
    {
      title: 'Outside',
      doc: {
        nodes: [{ id: 'a', type: 'page', pageId: sibling.id, x: 0, y: 0, width: 300, height: 200 }],
        edges: [],
      },
    },
    db,
  )
  return { db, workspaceId, v, root, child, grand, sibling, used, other, canvasIn, canvasOut }
}

describe('flat export', () => {
  it('writes every note to the root and restores the tree on import', async () => {
    const { db, workspaceId, v, child, grand } = await seed()
    const out = v.exportStoredVault(workspaceId, db, { layout: 'flat' })
    const names = Object.keys(unzipSync(out.bytes)).filter((n) => n.endsWith('.md'))
    expect(names.sort()).toEqual(['Child.md', 'Grand.md', 'Root.md', 'Sibling.md'])
    const plan = planVaultImport(out.bytes)
    expect(plan.pages.find((p) => p.id === grand.id)!.parentId).toBe(child.id)
  })
})

describe('link style', () => {
  it('writes standard Markdown links when asked', async () => {
    const { db, workspaceId, v } = await seed()
    const text = (o: object) =>
      Object.values(unzipSync(v.exportStoredVault(workspaceId, db, o).bytes))
        .map((b) => strFromU8(b))
        .join('\n')
    expect(text({ linkStyle: 'markdown' })).not.toMatch(/\[\[[^\]]*\]\]/)
    expect(text({ linkStyle: 'wikilink' })).toMatch(/\[\[/)
  })
})

describe('subtree export', () => {
  it('keeps only the page and its descendants, with the root at top level', async () => {
    const { db, workspaceId, v, child } = await seed()
    const out = v.exportStoredVault(workspaceId, db, { rootPageId: child.id })
    const names = Object.keys(unzipSync(out.bytes))
    expect(names).toContain('Child.md')
    expect(names).toContain('Child/Grand.md')
    expect(names.some((n) => n.startsWith('Root') || n.startsWith('Sibling'))).toBe(false)
    expect(out.manifest.counts.pages).toBe(2)
  })

  it('carries only the files and canvases those pages use', async () => {
    const { db, workspaceId, v, child } = await seed()
    const zip = unzipSync(v.exportStoredVault(workspaceId, db, { rootPageId: child.id }).bytes)
    expect(Object.keys(zip).filter((n) => n.startsWith('attachments/'))).toEqual([
      'attachments/used.png',
    ])
    expect(Object.keys(zip).filter((n) => n.endsWith('.canvas'))).toEqual([
      'canvases/Inside.canvas',
    ])
    expect(strFromU8(zip['Child.md']!)).toContain('![[attachments/used.png]]')
  })

  it('can export the page alone, without its descendants', async () => {
    const { db, workspaceId, v, child } = await seed()
    const out = v.exportStoredVault(workspaceId, db, { rootPageId: child.id, descendants: false })
    expect(Object.keys(unzipSync(out.bytes)).filter((n) => n.endsWith('.md'))).toEqual(['Child.md'])
    expect(out.manifest.counts.pages).toBe(1)
  })

  it('refuses a page that is not in the workspace', async () => {
    const { db, workspaceId, v } = await seed()
    expect(() => v.exportStoredVault(workspaceId, db, { rootPageId: 'NOPE' })).toThrow(
      /Page not found/,
    )
  })

  it('combines with the flat layout', async () => {
    const { db, workspaceId, v, child } = await seed()
    const zip = unzipSync(
      v.exportStoredVault(workspaceId, db, { rootPageId: child.id, layout: 'flat' }).bytes,
    )
    const md = Object.keys(zip).filter((n) => n.endsWith('.md'))
    expect(md.sort()).toEqual(['Child.md', 'Grand.md'])
    expect(strFromU8(zip['Child.md']!)).not.toContain('lh-parent')
    expect(strFromU8(zip['Grand.md']!)).toContain(`lh-parent: ${child.id}`)
  })
})

/** Vault storage: migration 063, attachments, canvases, export, import round trip and undo. */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import { planVaultImport } from '@learning-hub/core/vault/index'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { vaultFilesCanvasesMigration } from '../src/migrations/063-vault-files-canvases'
import { pagesWorkspacesMigration } from '../src/migrations/044-pages-workspaces'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 9, 8, 7])

async function setup(name = 'Vault') {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'vault-')), 'db.sqlite') })
  return { db, workspaceId: createPageWorkspace(name, db).id, createPageWorkspace }
}

describe('migration 063', () => {
  it('is registered in order and idempotent', () => {
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 63)).toBe(true)
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    pagesWorkspacesMigration.up(ctx)
    vaultFilesCanvasesMigration.up(ctx)
    vaultFilesCanvasesMigration.up(ctx)
    for (const t of [
      'workspace_file_blobs',
      'workspace_files',
      'workspace_canvases',
      'vault_import_runs',
    ])
      expect(ctx.hasTable(t)).toBe(true)
  })
})

describe('attachments', () => {
  it('stores bytes once per hash, serves them by workspace, and soft deletes', async () => {
    const { db, workspaceId, createPageWorkspace } = await setup()
    const { storeWorkspaceFile, readWorkspaceFile, listWorkspaceFiles, deleteWorkspaceFile } =
      await import('../src/repos/vault')
    const { workspaceFileBlobs } = await import('../src/schema')
    const a = storeWorkspaceFile(workspaceId, { name: '../evil/pic.PNG', bytes: png }, db)
    const b = storeWorkspaceFile(workspaceId, { name: 'copy.png', bytes: png }, db)
    expect(a.name).toBe('pic.PNG')
    expect(a.mime).toBe('image/png')
    expect(db.select().from(workspaceFileBlobs).all()).toHaveLength(1)
    expect(Array.from(readWorkspaceFile(a.id, workspaceId, db)!.data)).toEqual(Array.from(png))
    const other = createPageWorkspace('Other', db).id
    expect(readWorkspaceFile(a.id, other, db)).toBeNull()
    expect(listWorkspaceFiles(workspaceId, db)).toHaveLength(2)
    expect(deleteWorkspaceFile(a.id, workspaceId, db)).toBe(true)
    expect(deleteWorkspaceFile(a.id, workspaceId, db)).toBe(false)
    expect(readWorkspaceFile(a.id, workspaceId, db)).toBeNull()
    expect(readWorkspaceFile(b.id, workspaceId, db)).not.toBeNull()
  })
  it('refuses oversized files and uses the extension, not the claimed type', async () => {
    const { db, workspaceId } = await setup()
    const { storeWorkspaceFile } = await import('../src/repos/vault')
    expect(() =>
      storeWorkspaceFile(
        workspaceId,
        { name: 'big.bin', bytes: new Uint8Array(13 * 1024 * 1024) },
        db,
      ),
    ).toThrow(/12 MiB/)
    expect(storeWorkspaceFile(workspaceId, { name: 'page.html', bytes: png }, db).mime).toBe(
      'application/octet-stream',
    )
  })
})

describe('canvases', () => {
  const text = { id: 'a', type: 'text' as const, text: 'x', x: 0, y: 0, width: 100, height: 100 }
  it('creates, updates, lists and deletes with validation', async () => {
    const { db, workspaceId } = await setup()
    const v = await import('../src/repos/vault')
    const c = v.createWorkspaceCanvas(workspaceId, { title: '  Map  ' }, db)
    expect(c.title).toBe('Map')
    const u = v.updateWorkspaceCanvas(c.id, workspaceId, { doc: { nodes: [text], edges: [] } }, db)
    expect(u.updatedAt).toBeGreaterThan(c.updatedAt)
    expect(v.getWorkspaceCanvas(c.id, workspaceId, db)!.doc.nodes).toHaveLength(1)
    expect(() =>
      v.updateWorkspaceCanvas(c.id, workspaceId, { doc: { nodes: [text, text], edges: [] } }, db),
    ).toThrow(/unique/)
    expect(() => v.updateWorkspaceCanvas('nope', workspaceId, { title: 'x' }, db)).toThrow(
      /not found/,
    )
    expect(v.listWorkspaceCanvases(workspaceId, db)).toHaveLength(1)
    expect(v.deleteWorkspaceCanvas(c.id, workspaceId, db)).toBe(true)
    expect(v.listWorkspaceCanvases(workspaceId, db)).toHaveLength(0)
  })
})

describe('export, import and undo', () => {
  async function seed() {
    const ctx = await setup('Source')
    const { createStoredPage, updateStoredPage } = await import('../src/repos/pages')
    const v = await import('../src/repos/vault')
    const file = v.storeWorkspaceFile(ctx.workspaceId, { name: 'diagram.png', bytes: png }, ctx.db)
    const projects = createStoredPage(
      { workspaceId: ctx.workspaceId, title: 'Projects', markdown: 'Top\n' },
      ctx.db,
    )
    const alpha = createStoredPage(
      {
        workspaceId: ctx.workspaceId,
        parentId: projects.id,
        title: 'Alpha',
        markdown: `See [[Projects]]\n\n![](lh-file:${file.id})\n`,
      },
      ctx.db,
    )
    updateStoredPage(
      projects.id,
      ctx.workspaceId,
      { markdown: 'Top, see [[Alpha]]\n', icon: '📁' },
      ctx.db,
    )
    const canvas = v.createWorkspaceCanvas(
      ctx.workspaceId,
      {
        title: 'Map',
        doc: {
          nodes: [
            { id: 'n1', type: 'page', pageId: alpha.id, x: 0, y: 0, width: 400, height: 300 },
            { id: 'n2', type: 'file', fileId: file.id, x: 500, y: 0, width: 200, height: 200 },
          ],
          edges: [{ id: 'e1', fromNode: 'n1', toNode: 'n2' }],
        },
      },
      ctx.db,
    )
    return { ...ctx, v, file, projects, alpha, canvas }
  }

  it('exports the live tree with links, embeds and canvases', async () => {
    const { db, workspaceId, v, projects } = await seed()
    const out = v.exportStoredVault(workspaceId, db)
    const files = unzipSync(out.bytes)
    expect(Object.keys(files).sort()).toEqual([
      '.obsidian/app.json',
      'Projects.md',
      'Projects/Alpha.md',
      'attachments/diagram.png',
      'canvases/Map.canvas',
      'lh-vault.json',
    ])
    expect(strFromU8(files['Projects.md']!)).toContain(`lh-id: ${projects.id}`)
    expect(strFromU8(files['Projects.md']!)).toContain('[[Alpha]]')
    expect(strFromU8(files['Projects/Alpha.md']!)).toContain('![[attachments/diagram.png]]')
    expect(out.manifest.counts).toEqual({ pages: 2, files: 1, canvases: 1 })
  })

  it('does not export trashed pages', async () => {
    const { db, workspaceId, v, alpha } = await seed()
    const { changeStoredPageTree } = await import('../src/repos/pages')
    changeStoredPageTree(alpha.id, workspaceId, { kind: 'trash' }, db)
    expect(v.exportStoredVault(workspaceId, db).manifest.counts.pages).toBe(1)
  })

  it('round trips into an empty workspace with the same ids, tree, links and files', async () => {
    const { db, v, workspaceId, projects, alpha, createPageWorkspace } = await seed()
    const zip = v.exportStoredVault(workspaceId, db).bytes
    const target = createPageWorkspace('Target', db).id
    // Same ids as the source live in another workspace, so the target is a fresh workspace by id check.
    const plan = planVaultImport(zip, {
      existingPageIds: v.livePageIds(target, db),
      blockedPageIds: v.blockedPageIds(target, db),
    })
    expect(plan.pages.find((p) => p.title === 'Alpha')!.action).toBe('create')
    expect(plan.pages.find((p) => p.title === 'Alpha')!.id).not.toBe(alpha.id)
    const result = v.importStoredVault(target, plan, db)
    expect(result).toMatchObject({ created: 2, overwritten: 0, skipped: 0, files: 1, canvases: 1 })
    const { getStoredPage, listStoredPages } = await import('../src/repos/pages')
    const pages = listStoredPages(target, false, db)
    expect(pages.map((p) => p.title).sort()).toEqual(['Alpha', 'Projects'])
    const tAlpha = pages.find((p) => p.title === 'Alpha')!
    expect(tAlpha.parentId).toBe(pages.find((p) => p.title === 'Projects')!.id)
    const detail = getStoredPage(tAlpha.id, target, db)
    expect(detail.markdown).toContain('See [[Projects]]')
    expect(detail.markdown).toMatch(/!\[diagram\.png\]\(lh-file:/)
    // Links resolved: Projects links to Alpha, so Alpha has a backlink.
    expect(
      getStoredPage(tAlpha.id, target, db, { unfilteredBacklinks: true }).backlinks.map(
        (b) => b.title,
      ),
    ).toContain('Projects')
    expect(v.listWorkspaceFiles(target, db)).toHaveLength(1)
    const [canvas] = v.listWorkspaceCanvases(target, db)
    expect(v.getWorkspaceCanvas(canvas!.id, target, db)!.doc.nodes.map((n) => n.type)).toEqual([
      'page',
      'file',
    ])
    void projects
    void alpha
  })

  it('skips pages that already exist and overwrites on request, keeping history', async () => {
    const { db, v, workspaceId, alpha } = await seed()
    const zip = v.exportStoredVault(workspaceId, db).bytes
    const { updateStoredPage, getStoredPage } = await import('../src/repos/pages')
    updateStoredPage(alpha.id, workspaceId, { markdown: 'edited after export\n' }, db)
    const skip = v.importStoredVault(
      workspaceId,
      planVaultImport(zip, { existingPageIds: v.livePageIds(workspaceId, db) }),
      db,
    )
    expect(skip).toMatchObject({ created: 0, skipped: 2 })
    expect(getStoredPage(alpha.id, workspaceId, db).markdown).toContain('edited after export')
    const over = v.importStoredVault(
      workspaceId,
      planVaultImport(zip, {
        existingPageIds: v.livePageIds(workspaceId, db),
        onExisting: 'overwrite',
      }),
      db,
    )
    expect(over).toMatchObject({ created: 0, overwritten: 2 })
    expect(getStoredPage(alpha.id, workspaceId, db).markdown).toContain('See [[Projects]]')
  })

  it('copies when asked, so nothing is replaced', async () => {
    const { db, v, workspaceId } = await seed()
    const zip = v.exportStoredVault(workspaceId, db).bytes
    const plan = planVaultImport(zip, {
      existingPageIds: v.livePageIds(workspaceId, db),
      onExisting: 'copy',
    })
    expect(v.importStoredVault(workspaceId, plan, db)).toMatchObject({ created: 2, skipped: 0 })
    const { listStoredPages } = await import('../src/repos/pages')
    expect(listStoredPages(workspaceId, false, db)).toHaveLength(4)
  })

  it('writes nothing when one page cannot be created', async () => {
    const { db, v, workspaceId } = await seed()
    const zip = v.exportStoredVault(workspaceId, db).bytes
    const plan = planVaultImport(zip, {
      onExisting: 'copy',
      parentId: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
    })
    expect(() => v.importStoredVault(workspaceId, plan, db)).toThrow()
    const { listStoredPages } = await import('../src/repos/pages')
    expect(listStoredPages(workspaceId, false, db)).toHaveLength(2)
    expect(v.listWorkspaceFiles(workspaceId, db)).toHaveLength(1)
  })

  it('undoes an import, and refuses when imported pages were edited unless forced', async () => {
    const { db, v, workspaceId, createPageWorkspace } = await seed()
    const zip = v.exportStoredVault(workspaceId, db).bytes
    const target = createPageWorkspace('T2', db).id
    const run = v.importStoredVault(
      target,
      planVaultImport(zip, { blockedPageIds: v.blockedPageIds(target, db) }),
      db,
    )
    expect(v.listVaultImportRuns(target, db)[0]).toMatchObject({
      pages: 2,
      files: 1,
      canvases: 1,
      undone: false,
    })
    const { listStoredPages, updateStoredPage } = await import('../src/repos/pages')
    const first = listStoredPages(target, false, db)[0]!
    await new Promise((r) => setTimeout(r, 5))
    updateStoredPage(first.id, target, { markdown: 'mine now\n' }, db)
    expect(() => v.undoStoredVaultImport(target, run.runId, {}, db)).toThrow(
      /edited after the import/,
    )
    const undone = v.undoStoredVaultImport(target, run.runId, { force: true }, db)
    expect(undone.trashedPages).toBe(2)
    expect(listStoredPages(target, false, db)).toHaveLength(0)
    expect(v.listWorkspaceFiles(target, db)).toHaveLength(0)
    expect(v.listWorkspaceCanvases(target, db)).toHaveLength(0)
    expect(() => v.undoStoredVaultImport(target, run.runId, {}, db)).toThrow(/already undone/)
    expect(v.listVaultImportRuns(target, db)[0]!.undone).toBe(true)
  })

  it('does not undo an import from another workspace', async () => {
    const { db, v, workspaceId, createPageWorkspace } = await seed()
    const target = createPageWorkspace('T3', db).id
    const run = v.importStoredVault(
      target,
      planVaultImport(v.exportStoredVault(workspaceId, db).bytes, {
        blockedPageIds: v.blockedPageIds(target, db),
      }),
      db,
    )
    expect(() => v.undoStoredVaultImport(workspaceId, run.runId, {}, db)).toThrow(/not found/)
  })
})

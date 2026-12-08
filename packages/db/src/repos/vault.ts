/**
 * Vault storage: attachments, canvases, vault export and vault import (PR D).
 *
 * Layout of this file:
 *   1. Attachments: content-addressed blobs plus one row per file a workspace holds.
 *   2. Canvases: one JSON document per row, validated by core on every write.
 *   3. Export: read every live page, its blocks, files and canvases and hand them to
 *      the pure archive builder in core.
 *   4. Import: write a core `VaultPlan` in ONE transaction, then rebuild the link
 *      index so `[[links]]` between pages that arrived in the same batch resolve.
 *   5. Undo: remove exactly what one import created.
 *
 * Every function takes the workspace id and never reads or writes outside it.
 */
import { createHash } from 'node:crypto'
import { and, desc, eq, inArray, isNull } from 'drizzle-orm'
import {
  defaultRegistry,
  importMarkdown,
  type Block,
  newBlockId,
  serializeBlock,
} from '@learning-hub/core/blocks/index'
import { newItemId } from '@learning-hub/core/vault/ids'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import {
  PageError,
  createPage,
  normalizePageTarget,
  patchPage,
  trashPage,
  type Page,
} from '@learning-hub/core/pages/index'
import {
  MAX_ATTACHMENT_BYTES,
  NameAllocator,
  VAULT_ATTACHMENT_DIR,
  buildVaultArchive,
  extensionOf,
  fromJsonCanvas,
  gridOfPages,
  layoutPagePaths,
  mimeForName,
  parseJsonCanvas,
  safeSegment,
  serializeJsonCanvas,
  stemOf,
  toJsonCanvas,
  treeOfPages,
  summarizePlan,
  validateCanvasDoc,
  FILE_SRC_SCHEME,
  type CanvasDoc,
  type VaultExportPage,
  type VaultPlan,
} from '@learning-hub/core/vault/index'
import { getDb, type LearningHubDB } from '../client'
import { currentEpoch } from './workspace-vault-epochs'
import {
  pagePurges,
  vaultImportRuns,
  workspaceCanvases,
  workspaceFileBlobs,
  workspaceFiles,
  workspacePageAliases,
  workspacePageBodies,
  workspacePages,
  type WorkspaceFileRow,
} from '../schema'
import { withTransaction } from '../transaction'
import { assertStoredWorkspace } from './workspaces'
import { invalidatePageBlocks, readPageBlocks } from './blocks'
import { rebuildWorkspacePageLinks } from './page-links'
import { recordPageBodySnapshot, snapshotProps } from './page-history'
import type { StoredBlock } from '@learning-hub/core/history/index'

// ─── Attachments ─────────────────────────────────────────────────────────────

export interface StoredFile {
  id: string
  name: string
  mime: string
  bytes: number
  createdAt: number
}

const toStoredFile = (r: WorkspaceFileRow): StoredFile => ({
  id: r.id,
  name: r.name,
  mime: r.mime,
  bytes: r.bytes,
  createdAt: r.createdAt,
})

/** A file name is a name, not a path: the last segment, with control characters removed. */
export function cleanFileName(raw: string): string {
  const last = raw.replace(/\\/g, '/').split('/').pop() ?? ''

  const name = last
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 200)
  return name === '' || name === '.' || name === '..' ? 'file' : name
}

/** Insert one file inside an open transaction. The blob is shared when the bytes already exist. */
function insertFile(
  handle: LearningHubDB,
  workspaceId: string,
  file: { id: string; name: string; bytes: Uint8Array },
  now: number,
): StoredFile {
  if (file.bytes.length > MAX_ATTACHMENT_BYTES)
    throw new PageError('file_too_large', 'Attachments can be at most 12 MiB')
  const hash = createHash('sha256').update(file.bytes).digest('hex')
  handle
    .insert(workspaceFileBlobs)
    .values({
      hash,
      bytes: file.bytes.length,
      dataBase64: Buffer.from(file.bytes).toString('base64'),
      createdAt: now,
    })
    .onConflictDoNothing()
    .run()
  const name = cleanFileName(file.name)
  const row = {
    id: file.id,
    workspaceId,
    name,
    // The type comes from the extension, never from what the uploader claimed.
    mime: mimeForName(name),
    bytes: file.bytes.length,
    hash,
    createdAt: now,
    deletedAt: null,
    // The workspace's current epoch: a device behind it cannot open this file (D1/D2).
    vaultEpoch: currentEpoch(workspaceId, { db: handle }),
  }
  handle.insert(workspaceFiles).values(row).run()
  return toStoredFile(row)
}

export function storeWorkspaceFile(
  workspaceId: string,
  input: { name: string; bytes: Uint8Array },
  db: LearningHubDB = getDb(),
): StoredFile {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    assertStoredWorkspace(workspaceId, handle)
    // Spec 27.17, ENC-163: a vault item id is 128 random bits with no time in it.
    return insertFile(handle, workspaceId, { id: newItemId(), ...input }, Date.now())
  }, db)
}

export function listWorkspaceFiles(workspaceId: string, db: LearningHubDB = getDb()): StoredFile[] {
  assertStoredWorkspace(workspaceId, db)
  return db
    .select()
    .from(workspaceFiles)
    .where(and(eq(workspaceFiles.workspaceId, workspaceId), isNull(workspaceFiles.deletedAt)))
    .orderBy(desc(workspaceFiles.createdAt))
    .all()
    .map(toStoredFile)
}

/** Bytes plus metadata for one live file, or null when it does not exist in this workspace. */
export function readWorkspaceFile(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): (StoredFile & { data: Uint8Array }) | null {
  assertStoredWorkspace(workspaceId, db)
  const row = db
    .select()
    .from(workspaceFiles)
    .where(
      and(
        eq(workspaceFiles.id, id),
        eq(workspaceFiles.workspaceId, workspaceId),
        isNull(workspaceFiles.deletedAt),
      ),
    )
    .get()
  if (!row) return null
  const blob = db
    .select()
    .from(workspaceFileBlobs)
    .where(eq(workspaceFileBlobs.hash, row.hash))
    .get()
  if (!blob) return null
  return { ...toStoredFile(row), data: new Uint8Array(Buffer.from(blob.dataBase64, 'base64')) }
}

/** Soft delete. Pages that still embed the file show a missing file note. */
export function deleteWorkspaceFile(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): boolean {
  assertStoredWorkspace(workspaceId, db)
  const res = db
    .update(workspaceFiles)
    .set({ deletedAt: Date.now() })
    .where(
      and(
        eq(workspaceFiles.id, id),
        eq(workspaceFiles.workspaceId, workspaceId),
        isNull(workspaceFiles.deletedAt),
      ),
    )
    .run()
  return res.changes > 0
}

/**
 * Rename a file. Pages and canvases point at the id, so nothing else changes; the new name
 * shows in the list and becomes the file name in the next export. The type follows the
 * new extension, so renaming `a.png` to `a.txt` stops it from being embedded as an image.
 */
export function renameWorkspaceFile(
  id: string,
  workspaceId: string,
  rawName: string,
  db: LearningHubDB = getDb(),
): StoredFile {
  assertStoredWorkspace(workspaceId, db)
  const name = cleanFileName(rawName)
  const res = db
    .update(workspaceFiles)
    .set({ name, mime: mimeForName(name) })
    .where(
      and(
        eq(workspaceFiles.id, id),
        eq(workspaceFiles.workspaceId, workspaceId),
        isNull(workspaceFiles.deletedAt),
      ),
    )
    .run()
  if (res.changes === 0) throw new PageError('not_found', 'File not found')
  const row = db.select().from(workspaceFiles).where(eq(workspaceFiles.id, id)).get()
  return toStoredFile(row as WorkspaceFileRow)
}

export interface FileUsage {
  fileId: string
  pages: { id: string; title: string }[]
  canvases: { id: string; title: string }[]
}

/**
 * Where each live file is used: page bodies (image blocks) and canvas file cards. A file
 * with no pages and no canvases is an orphan the person can delete safely.
 */
export function listFileUsage(workspaceId: string, db: LearningHubDB = getDb()): FileUsage[] {
  assertStoredWorkspace(workspaceId, db)
  const usage = new Map<string, FileUsage>(
    listWorkspaceFiles(workspaceId, db).map((f) => [
      f.id,
      { fileId: f.id, pages: [], canvases: [] },
    ]),
  )
  const pages = db
    .select({ id: workspacePages.id, title: workspacePages.title })
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
  for (const p of pages)
    for (const fileId of new Set(fileIdsInBlocks(readPageBlocks(p.id, db))))
      usage.get(fileId)?.pages.push({ id: p.id, title: p.title })
  for (const c of listWorkspaceCanvases(workspaceId, db)) {
    const full = getWorkspaceCanvas(c.id, workspaceId, db)
    if (!full) continue
    for (const n of full.doc.nodes)
      if (n.type === 'file') {
        const u = usage.get(n.fileId)
        if (u && !u.canvases.some((x) => x.id === c.id))
          u.canvases.push({ id: c.id, title: c.title })
      }
  }
  return [...usage.values()]
}

// ─── Canvases ────────────────────────────────────────────────────────────────

export interface StoredCanvas {
  id: string
  title: string
  doc: CanvasDoc
  createdAt: number
  updatedAt: number
}

function checkDoc(doc: unknown): CanvasDoc {
  const v = validateCanvasDoc(doc)
  if (!v.ok) throw new PageError('invalid_canvas', v.error)
  return v.doc
}
const cleanTitle = (t: string) => t.replace(/\s+/g, ' ').trim().slice(0, 200) || 'Untitled canvas'

export function listWorkspaceCanvases(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): Omit<StoredCanvas, 'doc'>[] {
  assertStoredWorkspace(workspaceId, db)
  return db
    .select()
    .from(workspaceCanvases)
    .where(and(eq(workspaceCanvases.workspaceId, workspaceId), isNull(workspaceCanvases.deletedAt)))
    .orderBy(desc(workspaceCanvases.updatedAt))
    .all()
    .map((r) => ({ id: r.id, title: r.title, createdAt: r.createdAt, updatedAt: r.updatedAt }))
}

export function getWorkspaceCanvas(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): StoredCanvas | null {
  assertStoredWorkspace(workspaceId, db)
  const r = db
    .select()
    .from(workspaceCanvases)
    .where(
      and(
        eq(workspaceCanvases.id, id),
        eq(workspaceCanvases.workspaceId, workspaceId),
        isNull(workspaceCanvases.deletedAt),
      ),
    )
    .get()
  return r
    ? { id: r.id, title: r.title, doc: r.doc, createdAt: r.createdAt, updatedAt: r.updatedAt }
    : null
}

export function createWorkspaceCanvas(
  workspaceId: string,
  input: { title?: string; doc?: unknown },
  db: LearningHubDB = getDb(),
): StoredCanvas {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    assertStoredWorkspace(workspaceId, handle)
    const now = Date.now()
    const doc = checkDoc(input.doc ?? { nodes: [], edges: [] })
    const row = {
      // Spec 27.17, ENC-163: a canvas id is random too, so the id reveals no creation time.
      id: newItemId(),
      workspaceId,
      title: cleanTitle(input.title ?? ''),
      doc,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }
    handle.insert(workspaceCanvases).values(row).run()
    return { id: row.id, title: row.title, doc, createdAt: now, updatedAt: now }
  }, db)
}

export function updateWorkspaceCanvas(
  id: string,
  workspaceId: string,
  patch: { title?: string; doc?: unknown },
  db: LearningHubDB = getDb(),
): StoredCanvas {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const current = getWorkspaceCanvas(id, workspaceId, handle)
    if (!current) throw new PageError('not_found', 'Canvas not found')
    const doc = patch.doc === undefined ? current.doc : checkDoc(patch.doc)
    const title = patch.title === undefined ? current.title : cleanTitle(patch.title)
    const updatedAt = Math.max(Date.now(), current.updatedAt + 1)
    handle
      .update(workspaceCanvases)
      .set({ title, doc, updatedAt })
      .where(eq(workspaceCanvases.id, id))
      .run()
    return { ...current, title, doc, updatedAt }
  }, db)
}

export function deleteWorkspaceCanvas(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): boolean {
  assertStoredWorkspace(workspaceId, db)
  return (
    db
      .update(workspaceCanvases)
      .set({ deletedAt: Date.now() })
      .where(
        and(
          eq(workspaceCanvases.id, id),
          eq(workspaceCanvases.workspaceId, workspaceId),
          isNull(workspaceCanvases.deletedAt),
        ),
      )
      .run().changes > 0
  )
}

// ─── Export ──────────────────────────────────────────────────────────────────

export interface VaultExportOptions {
  /** `folders` mirrors the tree as folders (default); `flat` writes every note to the root. */
  layout?: 'folders' | 'flat'
  /** `markdown` writes standard `[text](path.md)` links instead of `[[wikilinks]]`. */
  linkStyle?: 'wikilink' | 'markdown'
  /** Export only this page and its descendants. Canvases and files follow what they use. */
  rootPageId?: string
  /** With `rootPageId`: false exports that one page only, without its descendants (default true). */
  descendants?: boolean
  /**
   * Only these pages are exported. The web route passes the pages the asking principal may open
   * (the page resolver's answer), so a page they are denied is not in the zip. Omitted: every live
   * page, which is what a caller with no principal (a script, a test) gets.
   */
  readablePageIds?: ReadonlySet<string>
}

/** Ids of stored files used by image blocks (`lh-file:<id>`). Blocks are stored flat. */
export function fileIdsInBlocks(blocks: readonly Block[]): string[] {
  const out: string[] = []
  for (const b of blocks) {
    const src = b.type === 'image' ? b.props.src : undefined
    if (typeof src === 'string' && src.startsWith(FILE_SRC_SCHEME))
      out.push(src.slice(FILE_SRC_SCHEME.length))
  }
  return out
}

/** Every live page, file and canvas of a workspace as a vault `.zip`, or one subtree of it. */
export function exportStoredVault(
  workspaceId: string,
  db: LearningHubDB = getDb(),
  options: VaultExportOptions = {},
) {
  const workspace = assertStoredWorkspace(workspaceId, db) as { name?: string } | undefined
  let pages: Page[] = db
    .select()
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
  const readable = options.readablePageIds
  if (readable) {
    pages = pages
      .filter((p) => readable.has(p.id))
      // A page whose parent is left out becomes a top-level note, so the zip never names a hidden parent.
      .map((p) => (p.parentId !== null && !readable.has(p.parentId) ? { ...p, parentId: null } : p))
  }
  const subtree = options.rootPageId
  if (subtree) {
    // Keep the root and everything below it. The root itself becomes a top-level note.
    if (!pages.some((p) => p.id === subtree)) throw new PageError('not_found', 'Page not found')
    const kids = new Map<string, string[]>()
    for (const p of pages)
      if (p.parentId) kids.set(p.parentId, [...(kids.get(p.parentId) ?? []), p.id])
    const keep = new Set<string>([subtree])
    for (const queue = options.descendants === false ? [] : [subtree]; queue.length > 0;) {
      for (const k of kids.get(queue.shift() as string) ?? [])
        if (!keep.has(k)) {
          keep.add(k)
          queue.push(k)
        }
    }
    pages = pages
      .filter((p) => keep.has(p.id))
      .map((p) => (p.id === subtree ? { ...p, parentId: null } : p))
  }
  const aliasRows = db
    .select()
    .from(workspacePageAliases)
    .where(eq(workspacePageAliases.workspaceId, workspaceId))
    .all()
  const aliasesByPage = new Map<string, string[]>()
  for (const a of aliasRows) {
    // Legacy note ids are bookkeeping for the notes bridge, not names a person chose.
    if (a.legacyNoteId !== null || a.alias === a.pageId) continue
    aliasesByPage.set(a.pageId, [...(aliasesByPage.get(a.pageId) ?? []), a.alias])
  }
  const blocks = new Map(pages.map((p) => [p.id, readPageBlocks(p.id, db)]))
  const exportPages: VaultExportPage[] = pages.map((p) => ({
    id: p.id,
    parentId: p.parentId,
    title: p.title,
    icon: p.icon,
    kind: p.kind,
    locked: p.locked,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    position: p.position,
    markdown: '',
    properties: p.properties,
    aliases: aliasesByPage.get(p.id) ?? [],
  }))
  // A subtree export carries only the canvases that show its pages and the files they use.
  const pageIds = new Set(pages.map((p) => p.id))
  const usedFiles = new Set<string>()
  if (subtree)
    for (const list of blocks.values()) for (const id of fileIdsInBlocks(list)) usedFiles.add(id)
  const canvases = listWorkspaceCanvases(workspaceId, db).flatMap((c) => {
    const full = getWorkspaceCanvas(c.id, workspaceId, db)
    if (!full) return []
    if (subtree) {
      if (!full.doc.nodes.some((n) => n.type === 'page' && pageIds.has(n.pageId))) return []
      for (const n of full.doc.nodes) if (n.type === 'file') usedFiles.add(n.fileId)
    }
    return [{ id: full.id, title: full.title, doc: full.doc }]
  })
  const files = listWorkspaceFiles(workspaceId, db)
    .reverse()
    .filter((f) => !subtree || usedFiles.has(f.id))
    .flatMap((f) => {
      const full = readWorkspaceFile(f.id, workspaceId, db)
      return full ? [{ id: f.id, name: f.name, mime: f.mime, bytes: full.data }] : []
    })
  return buildVaultArchive({
    workspaceName: workspace?.name ?? 'Learning Hub',
    pages: exportPages,
    blocks,
    files,
    canvases,
    layout: options.layout,
    linkStyle: options.linkStyle,
    now: new Date(),
  })
}

// ─── Import ──────────────────────────────────────────────────────────────────

/** Ids of live pages, for the planner's "already exists" check. */
export function livePageIds(workspaceId: string, db: LearningHubDB = getDb()): Set<string> {
  assertStoredWorkspace(workspaceId, db)
  return new Set(
    db
      .select({ id: workspacePages.id })
      .from(workspacePages)
      .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
      .all()
      .map((r) => r.id),
  )
}

/** Ids that exist in the database but are not live pages of this workspace (other workspaces, trash). */
export function blockedPageIds(workspaceId: string, db: LearningHubDB = getDb()): Set<string> {
  assertStoredWorkspace(workspaceId, db)
  return new Set(
    db
      .select({
        id: workspacePages.id,
        ws: workspacePages.workspaceId,
        deletedAt: workspacePages.deletedAt,
      })
      .from(workspacePages)
      .all()
      .filter((r) => r.ws !== workspaceId || r.deletedAt !== null)
      .map((r) => r.id),
  )
}

/**
 * The pages this workspace purged (#6092). A bundle can still hold one, and a purge is final, so the
 * import leaves those out instead of writing them back.
 */
export function purgedPageIds(workspaceId: string, db: LearningHubDB = getDb()): Set<string> {
  return new Set(
    db
      .select({ id: pagePurges.pageId })
      .from(pagePurges)
      .where(eq(pagePurges.workspaceId, workspaceId))
      .all()
      .map((row) => row.id),
  )
}

export interface VaultImportResult {
  runId: string
  created: number
  overwritten: number
  skipped: number
  /** Pages the plan held and this workspace had purged, left out on purpose (#6092). */
  purged: string[]
  files: number
  canvases: number
}

/**
 * Write a plan. Everything happens in one transaction: if any page cannot be created (depth
 * limit, bad parent, locked target) nothing is written. `fingerprint` must match the plan the
 * user previewed; a mismatch means the inputs changed after the preview.
 */
export function importStoredVault(
  workspaceId: string,
  plan: VaultPlan,
  db: LearningHubDB = getDb(),
): VaultImportResult {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    assertStoredWorkspace(workspaceId, handle)
    let pages = new Map<string, Page>(
      handle
        .select()
        .from(workspacePages)
        .where(eq(workspacePages.workspaceId, workspaceId))
        .all()
        .map((p) => [p.id, p]),
    )
    // Time must not move backwards relative to any stored page (page operations check it).
    const now = Math.max(Date.now(), ...[...pages.values()].map((p) => p.updatedAt))
    const created: string[] = []
    const overwritten: string[] = []
    const purged: string[] = []
    // A page the person purged does not come back out of a bundle that still holds it (#6092). The
    // ledger is read inside the same transaction as the writes, so the import either honours it or
    // writes nothing at all.
    const purgedIds = purgedPageIds(workspaceId, handle)
    let skipped = 0
    for (const planned of plan.pages) {
      if (purgedIds.has(planned.id)) {
        purged.push(planned.id)
        continue
      }
      if (planned.action === 'skip') {
        skipped += 1
        continue
      }
      if (planned.action === 'overwrite') {
        // Overwrite goes through the same patch rules as an edit: a locked page refuses.
        const before = pages.get(planned.id) as Page
        const change = patchPage(
          pages,
          planned.id,
          workspaceId,
          {
            title: planned.title,
            icon: planned.icon,
            properties: planned.properties,
          },
          now,
        )
        pages = change.pages
        for (const p of change.changed) {
          assertScopeHeld(handle, {
            table: workspacePages,
            tableName: 'workspace_pages',
            key: eq(workspacePages.id, p.id),
            column: workspacePages.workspaceId,
            expected: p.workspaceId,
          })
          handle
            .insert(workspacePages)
            .values(p)
            .onConflictDoUpdate({
              target: workspacePages.id,
              set: p,
              setWhere: scopeHeld(workspacePages.workspaceId, p.workspaceId),
            })
            .run()
        }
        // Keep the old body as a page history version, so an overwrite can be reverted.
        const previous = readPageBlocks(planned.id, handle)
        const nextBlocks = writeBody(handle, planned.id, planned.markdown, now)
        recordPageBodySnapshot(handle, {
          pageId: planned.id,
          previous: previous.map(serializeBlock) as StoredBlock[],
          previousProps: snapshotProps(before),
          blocks: nextBlocks as StoredBlock[],
          props: snapshotProps(change.changed[0] as Page),
          now,
        })
        overwritten.push(planned.id)
        continue
      }
      const change = createPage(
        pages,
        {
          id: planned.id,
          workspaceId,
          parentId: planned.parentId,
          kind: planned.kind as Page['kind'],
          title: planned.title,
          properties: planned.properties,
        },
        now,
      )
      pages = change.pages
      const page: Page = {
        ...(change.changed[0] as Page),
        icon: planned.icon,
        locked: planned.locked,
        createdAt: planned.createdAt !== null && planned.createdAt <= now ? planned.createdAt : now,
      }
      handle.insert(workspacePages).values(page).run()
      pages.set(page.id, page)
      writeBody(handle, page.id, planned.markdown, now)
      for (const alias of planned.aliases) {
        // Aliases are unique per workspace; a taken one is left with its owner.
        handle
          .insert(workspacePageAliases)
          .values({
            workspaceId,
            alias,
            // Filled here so an imported name clashes on the same rule a typed one does (KNW-282).
            normalized: normalizePageTarget(alias),
            pageId: page.id,
            legacyNoteId: null,
          })
          .onConflictDoNothing()
          .run()
      }
      created.push(page.id)
    }
    for (const f of plan.files)
      insertFile(handle, workspaceId, { id: f.id, name: f.name, bytes: f.bytes }, now)
    for (const c of plan.canvases) {
      handle
        .insert(workspaceCanvases)
        .values({
          id: c.id,
          workspaceId,
          title: cleanTitle(c.title),
          doc: checkDoc(c.doc),
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        })
        .run()
    }
    // Pass two: links between pages of this batch resolve now that every page exists.
    rebuildWorkspacePageLinks(handle, workspaceId)
    const runId = newBlockId()
    const summary = summarizePlan(plan)
    handle
      .insert(vaultImportRuns)
      .values({
        id: runId,
        workspaceId,
        pageIds: created,
        fileIds: plan.files.map((f) => f.id),
        canvasIds: plan.canvases.map((c) => c.id),
        overwrittenIds: overwritten,
        summary,
        stamp: now,
        createdAt: Date.now(),
        undoneAt: null,
      })
      .run()
    return {
      runId,
      created: created.length,
      overwritten: overwritten.length,
      skipped,
      purged,
      files: plan.files.length,
      canvases: plan.canvases.length,
    }
  }, db)
}

function writeBody(handle: LearningHubDB, pageId: string, markdown: string, now: number) {
  const blocks = importMarkdown(defaultRegistry, markdown, { pageId, newId: newBlockId }).blocks
  handle
    .insert(workspacePageBodies)
    .values({ pageId, blocks: blocks.map(serializeBlock), updatedAt: now })
    .onConflictDoUpdate({
      target: workspacePageBodies.pageId,
      set: { blocks: blocks.map(serializeBlock), updatedAt: now },
    })
    .run()
  invalidatePageBlocks(handle, pageId)
  return blocks.map(serializeBlock)
}

// ─── Undo ────────────────────────────────────────────────────────────────────

export function listVaultImportRuns(workspaceId: string, db: LearningHubDB = getDb()) {
  assertStoredWorkspace(workspaceId, db)
  return db
    .select()
    .from(vaultImportRuns)
    .where(eq(vaultImportRuns.workspaceId, workspaceId))
    .orderBy(desc(vaultImportRuns.createdAt))
    .all()
    .map((r) => ({
      id: r.id,
      createdAt: r.createdAt,
      undone: r.undoneAt !== null,
      pages: r.pageIds.length,
      overwritten: r.overwrittenIds.length,
      files: r.fileIds.length,
      canvases: r.canvasIds.length,
    }))
}

/**
 * Undo one import: the pages it created go to the trash (so Restore still works), its files
 * and canvases are soft deleted. Pages edited after the import block the undo unless `force`
 * is set, because trashing them would throw the edits away. Overwritten pages are not
 * reverted here: each overwrite is a page history version the user can restore.
 */
export function undoStoredVaultImport(
  workspaceId: string,
  runId: string,
  opts: { force?: boolean } = {},
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    assertStoredWorkspace(workspaceId, handle)
    const run = handle
      .select()
      .from(vaultImportRuns)
      .where(and(eq(vaultImportRuns.id, runId), eq(vaultImportRuns.workspaceId, workspaceId)))
      .get()
    if (!run) throw new PageError('not_found', 'Import not found')
    if (run.undoneAt !== null)
      throw new PageError('already_undone', 'This import was already undone')
    let pages = new Map<string, Page>(
      handle
        .select()
        .from(workspacePages)
        .where(eq(workspacePages.workspaceId, workspaceId))
        .all()
        .map((p) => [p.id, p]),
    )
    const mine = new Set(run.pageIds)
    const live = run.pageIds
      .map((id) => pages.get(id))
      .filter((p): p is Page => !!p && p.deletedAt === null)
    const edited = live.filter((p) => p.updatedAt > run.stamp)
    if (edited.length > 0 && !opts.force)
      throw new PageError(
        'edited_after_import',
        `${edited.length} imported page(s) were edited after the import. Undo again with force to trash them anyway.`,
      )
    const now = Math.max(Date.now(), ...[...pages.values()].map((p) => p.updatedAt))
    // Roots first: trashing a root takes its whole subtree, so skip pages already covered.
    const roots = live.filter((p) => !p.parentId || !mine.has(p.parentId))
    let trashed = 0
    for (const root of roots) {
      const current = pages.get(root.id)
      if (!current || current.deletedAt !== null) continue
      const change = trashPage(pages, root.id, workspaceId, now)
      pages = change.pages
      for (const p of change.changed) {
        assertScopeHeld(handle, {
          table: workspacePages,
          tableName: 'workspace_pages',
          key: eq(workspacePages.id, p.id),
          column: workspacePages.workspaceId,
          expected: p.workspaceId,
        })
        handle
          .insert(workspacePages)
          .values(p)
          .onConflictDoUpdate({
            target: workspacePages.id,
            set: p,
            setWhere: scopeHeld(workspacePages.workspaceId, p.workspaceId),
          })
          .run()
        trashed += 1
      }
    }
    if (run.fileIds.length > 0)
      handle
        .update(workspaceFiles)
        .set({ deletedAt: now })
        .where(and(inArray(workspaceFiles.id, run.fileIds), isNull(workspaceFiles.deletedAt)))
        .run()
    if (run.canvasIds.length > 0)
      handle
        .update(workspaceCanvases)
        .set({ deletedAt: now })
        .where(
          and(inArray(workspaceCanvases.id, run.canvasIds), isNull(workspaceCanvases.deletedAt)),
        )
        .run()
    handle.update(vaultImportRuns).set({ undoneAt: now }).where(eq(vaultImportRuns.id, runId)).run()
    rebuildWorkspacePageLinks(handle, workspaceId)
    return { trashedPages: trashed, files: run.fileIds.length, canvases: run.canvasIds.length }
  }, db)
}

// ─── Canvas files (.canvas) against the live workspace ──────────────────────

/**
 * Archive-style paths for the live pages and files of a workspace, the same layout the
 * vault export uses. A `.canvas` file written or read on its own (outside a zip) is
 * resolved against these, so a canvas exported alone and imported again finds the same cards.
 */
export function workspacePathMaps(workspaceId: string, db: LearningHubDB = getDb()) {
  const pages: Page[] = db
    .select()
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
  const pagePaths = layoutPagePaths(pages)
  const names = new NameAllocator()
  const filePaths = new Map<string, string>()
  for (const f of listWorkspaceFiles(workspaceId, db).reverse()) {
    const ext = extensionOf(f.name)
    const claimed = names.claim(
      VAULT_ATTACHMENT_DIR,
      safeSegment(stemOf(f.name), 'file'),
      ext ? `.${ext}` : '',
    )
    filePaths.set(f.id, `${VAULT_ATTACHMENT_DIR}/${claimed}`)
  }
  const pageByPath = new Map([...pagePaths].map(([id, p]) => [p.toLowerCase(), id]))
  const fileByPath = new Map([...filePaths].map(([id, p]) => [p.toLowerCase(), id]))
  return { pagePaths, filePaths, pageByPath, fileByPath }
}

/** One canvas as JSON Canvas text, ready to download as `<title>.canvas`. */
export function exportStoredCanvas(id: string, workspaceId: string, db: LearningHubDB = getDb()) {
  const canvas = getWorkspaceCanvas(id, workspaceId, db)
  if (!canvas) throw new PageError('not_found', 'Canvas not found')
  const maps = workspacePathMaps(workspaceId, db)
  const raw = toJsonCanvas(canvas.doc, {
    pagePath: (pid) => maps.pagePaths.get(pid) ?? null,
    filePath: (fid) => maps.filePaths.get(fid) ?? null,
  })
  return { title: canvas.title, text: serializeJsonCanvas(raw) }
}

/** Read a `.canvas` file into a new canvas. Returns the canvas and what the reader had to skip. */
export function importStoredCanvas(
  workspaceId: string,
  input: { text: string; title?: string },
  db: LearningHubDB = getDb(),
) {
  const parsed = parseJsonCanvas(input.text)
  if (parsed.issues.some((i) => i.severity === 'error'))
    throw new PageError('invalid_canvas', parsed.issues[0]?.message ?? 'Canvas could not be read')
  const maps = workspacePathMaps(workspaceId, db)
  const clean = (p: string) => p.replace(/^\/+/, '').toLowerCase()
  const doc = fromJsonCanvas(parsed.canvas, {
    pageIdForPath: (p) => maps.pageByPath.get(clean(p)) ?? null,
    fileIdForPath: (p) => maps.fileByPath.get(clean(p)) ?? null,
  })
  const canvas = createWorkspaceCanvas(workspaceId, { title: input.title, doc }, db)
  return { canvas, issues: parsed.issues }
}

/** A new canvas that shows the page tree: one card per live page, parents joined to children. */
export function createPageTreeCanvas(
  workspaceId: string,
  layout: 'tree' | 'grid',
  title: string,
  db: LearningHubDB = getDb(),
) {
  const pages = db
    .select()
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
    .filter((p) => p.kind !== 'row')
    .sort((a, b) => (a.position < b.position ? -1 : a.position > b.position ? 1 : 0))
  const doc =
    layout === 'grid'
      ? gridOfPages(pages.slice(0, 200).map((p) => p.id))
      : treeOfPages(pages.slice(0, 200).map((p) => ({ id: p.id, parentId: p.parentId })))
  return createWorkspaceCanvas(workspaceId, { title, doc }, db)
}

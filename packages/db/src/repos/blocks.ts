import { copyBlockTree } from '@learning-hub/core/blocks/copy'
import { PAGE_BLOCK_LIMIT } from '@learning-hub/core/blocks/clipboard-bridge'
/**
 * Block storage (bundle 1b): one row per block in `workspace_blocks`, built on the pure tree
 * operations in `@learning-hub/core/blocks`.
 *
 * `workspace_page_bodies.blocks` (the JSON array) stays the copy every existing writer produces.
 * A page is copied into rows lazily, on its first tree read or block edit, and the copy is
 * recorded in `blocks_migrated_at`. Any code that writes the JSON array must call
 * `invalidatePageBlocks` in the same transaction, which drops the rows and clears the marker so the
 * next read copies again. The JSON array is never modified by this module.
 */
import { eq, sql } from 'drizzle-orm'
import { currentEpoch } from './workspace-vault-epochs'
import {
  BlockOpError,
  appendChecklistItem,
  checklistEnter,
  childrenOf,
  checkIntegrity,
  convertBlock,
  defaultRegistry,
  deleteBlock,
  insertBlock,
  moveBlock,
  moveChecklistItem,
  newBlockId,
  parseBlock,
  restoreBlock,
  serializeBlock,
  setChecklistItemChecked,
  sortSiblings,
  toBlockMap,
  toggleChecklistItem,
  updateBlock,
  type Block,
  type BlockMap,
  type IntegrityIssue,
  type InsertInput,
  type OpResult,
  type Runs,
  textToRuns,
} from '@learning-hub/core/blocks/index'
import type { StoredBlock } from '@learning-hub/core/history/index'
import type { Page } from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import {
  workspaceBlocks,
  workspacePageBodies,
  workspacePages,
  workspacePageAliases,
} from '../schema'
import { withTransaction } from '../transaction'
import { readStoredPageBlocks, rowToBlock } from './page-body'
import { recordPageBodySnapshot, snapshotProps } from './page-history'
import { rebuildWorkspacePageLinks } from './page-links'
import { reindexPageTags } from './note-tag-index'

/** Proposed limits from BLK-008. They are constants here, not measured values. */
export const MAX_PAGE_BLOCKS = PAGE_BLOCK_LIMIT
export const MAX_BLOCK_TEXT_CHARS = 100_000
export const MAX_BLOCK_PROPS_BYTES = 64 * 1024

export class BlockLimitError extends Error {
  constructor(
    readonly code: 'page-full' | 'text-too-long' | 'props-too-large',
    message: string,
  ) {
    super(message)
    this.name = 'BlockLimitError'
  }
}

type Row = typeof workspaceBlocks.$inferSelect

/**
 * The epoch the page's workspace is sealed at. Content rows carry it so a device that is behind the
 * epoch cannot open what a later epoch sealed (D1/D2); the column defaults to 1 for a workspace
 * that has never bumped.
 */
function epochForPage(db: LearningHubDB, pageId: string): number {
  const page = db
    .select({ workspaceId: workspacePages.workspaceId })
    .from(workspacePages)
    .where(eq(workspacePages.id, pageId))
    .get()
  return page ? currentEpoch(page.workspaceId, { db }) : 1
}

function blockToRow(block: Block, vaultEpoch: number): Row {
  const raw = serializeBlock(block)
  return {
    id: block.id,
    pageId: block.pageId,
    parentId: block.parentId,
    type: raw.type as string,
    props: (raw.props ?? {}) as Record<string, unknown>,
    text: (raw.text ?? []) as unknown[],
    position: block.position,
    dir: block.dir ?? null,
    createdAt: block.createdAt,
    updatedAt: block.updatedAt,
    vaultEpoch,
    deletedAt: block.deletedAt,
  }
}

/** Rows or the JSON copy, without writing anything. Used to read the previous body before an overwrite. */
export function readPageBlocks(pageId: string, db: LearningHubDB = getDb()): Block[] {
  return readStoredPageBlocks(db, pageId)
}

/**
 * Drop the page's block rows and clear the marker. Call it in the same transaction as any write of
 * `workspace_page_bodies.blocks`, so the rows can never be older than the JSON array.
 */
export function invalidatePageBlocks(db: LearningHubDB, pageId: string): void {
  db.delete(workspaceBlocks).where(eq(workspaceBlocks.pageId, pageId)).run()
  db.update(workspacePageBodies)
    .set({ blocksMigratedAt: null })
    .where(eq(workspacePageBodies.pageId, pageId))
    .run()
}

/**
 * Copy the JSON body into rows when the page has not been copied yet. Block ids are preserved and
 * nothing is parsed from Markdown. A raw entry with no id, or an id already used on the page, cannot
 * be a row; those are counted and left in the JSON array. Returns the number of rows written.
 */
function migrateLocked(db: LearningHubDB, pageId: string): { written: number; skipped: number } {
  const body = db
    .select()
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, pageId))
    .get()
  if (!body || (body.blocksMigratedAt !== null && body.blocksMigratedAt !== undefined))
    return { written: 0, skipped: 0 }
  // Rows from an interrupted copy cannot exist (one transaction), but a stale set would be wrong.
  db.delete(workspaceBlocks).where(eq(workspaceBlocks.pageId, pageId)).run()
  const seen = new Set<string>()
  const epoch = epochForPage(db, pageId)
  const rows: Row[] = []
  let skipped = 0
  for (const raw of Array.isArray(body.blocks) ? body.blocks : []) {
    const block = parseBlock(defaultRegistry, raw, pageId)
    if (block.id === '' || seen.has(block.id)) {
      skipped++
      continue
    }
    seen.add(block.id)
    // The row always belongs to the page it is stored for, as the JSON read in pages.ts already assumes.
    rows.push(blockToRow({ ...block, pageId }, epoch))
  }
  for (let i = 0; i < rows.length; i += 200)
    db.insert(workspaceBlocks)
      .values(rows.slice(i, i + 200))
      .run()
  db.update(workspacePageBodies)
    .set({ blocksMigratedAt: Date.now() })
    .where(eq(workspacePageBodies.pageId, pageId))
    .run()
  return { written: rows.length, skipped }
}

/** Depth first, siblings in order. Deleted blocks are left out unless asked for. One pass to group, no rescans. */
function inTreeOrder(blocks: BlockMap, includeDeleted: boolean): Block[] {
  const byParent = new Map<string | null, Block[]>()
  for (const b of blocks.values()) {
    if (!includeDeleted && b.deletedAt !== null) continue
    const list = byParent.get(b.parentId)
    if (list) list.push(b)
    else byParent.set(b.parentId, [b])
  }
  const out: Block[] = []
  const walk = (parentId: string | null) => {
    for (const b of sortSiblings(byParent.get(parentId) ?? [])) {
      out.push(b)
      walk(b.id)
    }
  }
  walk(null)
  return out
}

function loadMap(db: LearningHubDB, pageId: string): Map<string, Block> {
  return toBlockMap(
    db
      .select()
      .from(workspaceBlocks)
      .where(eq(workspaceBlocks.pageId, pageId))
      .all()
      .map(rowToBlock),
  )
}

/**
 * The page's blocks in tree order (one SELECT on the page index once copied). The first call for a
 * page that has only the JSON array copies it in one transaction.
 */
export function getPageTree(
  pageId: string,
  opts: { includeDeleted?: boolean; db?: LearningHubDB } = {},
): Block[] {
  const db = opts.db ?? getDb()
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    migrateLocked(handle, pageId)
    return inTreeOrder(loadMap(handle, pageId), opts.includeDeleted ?? false)
  }, db)
}

function textLength(text: Runs | undefined): number {
  let n = 0
  for (const run of text ?? []) n += typeof run.t === 'string' ? run.t.length : 0
  return n
}

function assertBlockLimits(block: Block): void {
  if (textLength(block.text) > MAX_BLOCK_TEXT_CHARS)
    throw new BlockLimitError(
      'text-too-long',
      `block text is over ${MAX_BLOCK_TEXT_CHARS} characters`,
    )
  if (JSON.stringify(block.props).length > MAX_BLOCK_PROPS_BYTES)
    throw new BlockLimitError(
      'props-too-large',
      `block props are over ${MAX_BLOCK_PROPS_BYTES} bytes`,
    )
}

/** Run one tree operation on the page's rows and persist exactly the blocks it changed. */
function applyOp(
  pageId: string,
  db: LearningHubDB | undefined,
  op: (blocks: BlockMap) => OpResult,
): Block[] {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const page = handle.select().from(workspacePages).where(eq(workspacePages.id, pageId)).get()
    if (!page) throw new BlockOpError('not-found', `page not found: ${pageId}`)
    const body = handle
      .select()
      .from(workspacePageBodies)
      .where(eq(workspacePageBodies.pageId, pageId))
      .get()
    if (!body)
      handle.insert(workspacePageBodies).values({ pageId, blocks: [], updatedAt: Date.now() }).run()
    migrateLocked(handle, pageId)
    const before = loadMap(handle, pageId)
    const result = op(before)
    for (const b of result.changed) assertBlockLimits(b)
    const epoch = currentEpoch(page.workspaceId, { db: handle })
    for (const b of result.changed) {
      const row = blockToRow(b, epoch)
      handle
        .insert(workspaceBlocks)
        .values(row)
        .onConflictDoUpdate({ target: [workspaceBlocks.pageId, workspaceBlocks.id], set: row })
        .run()
    }
    if (result.changed.length) {
      // A block write is a body write, so the page takes the same three follow-ups a Markdown save
      // takes (pages.ts updateStoredPage): one history snapshot, rebuilt workspace links and a
      // reindexed tag table, all inside this transaction so a refusal anywhere leaves no trace.
      const now = Date.now()
      // Document order, deleted rows included, the way a Markdown save hands its body over: the
      // snapshot diff reads in reading order instead of in whatever order the rows came back.
      const previous = inTreeOrder(before, true).map(serializeBlock) as StoredBlock[]
      const blocks = inTreeOrder(result.blocks, true).map(serializeBlock) as StoredBlock[]
      recordPageBodySnapshot(handle, {
        pageId,
        previous,
        previousProps: snapshotProps(page as unknown as Page),
        blocks,
        props: snapshotProps(page as unknown as Page),
        now,
      })
      rebuildWorkspacePageLinks(handle, page.workspaceId)
      reindexPageTags(handle, page.workspaceId, pageId)
      // A body edit is an edit of the page, the way a Markdown save is: the page row's updatedAt
      // moves, so "last edited" and the computed edited_time columns see it.
      handle
        .update(workspacePages)
        .set({ updatedAt: now })
        .where(eq(workspacePages.id, pageId))
        .run()
    }
    return result.changed
  }, db)
}

/** Insert a block. Refused with `page-full` once the page holds MAX_PAGE_BLOCKS rows (deleted rows count). */
/** One ordered op, the same vocabulary the blocks PATCH body speaks. */
export type PageBlockOp =
  | {
      kind: 'insert'
      id?: string
      parentId?: string | null
      index?: number
      type: string
      text?: Runs
      props?: unknown
      /** The block's own direction (spec 09 COL-1210); absent leaves it auto. */
      dir?: 'auto' | 'ltr' | 'rtl'
    }
  | { kind: 'update'; id: string; text?: Runs; props?: unknown; dir?: 'auto' | 'ltr' | 'rtl' }
  | { kind: 'move'; id: string; parentId: string | null; index: number }
  | { kind: 'convert'; id: string; type: string; props?: unknown }
  | { kind: 'delete'; id: string }
  | { kind: 'restore'; id: string }

/** One op against the working map, through the same calls the single-op entry points make. */
function applyOneBlockOp(
  blocks: BlockMap,
  op: PageBlockOp,
  pageId: string,
  opts: { maxDepth?: number; now?: number },
): OpResult {
  switch (op.kind) {
    case 'insert': {
      const id = op.id ?? newBlockId()
      const inserted = insertBlock(
        defaultRegistry,
        blocks,
        {
          id,
          pageId,
          type: op.type,
          parentId: op.parentId ?? null,
          index: op.index,
          text: op.text,
          props: op.props,
        },
        opts.maxDepth,
      )
      if (op.dir === undefined) return inserted
      // The direction is an ordinary edit on the new row, so it takes the same path as an update.
      const directed = updateBlock(defaultRegistry, inserted.blocks, id, { dir: op.dir }, opts.now)
      const changed = new Map(inserted.changed.map((b) => [b.id, b]))
      for (const b of directed.changed) changed.set(b.id, b)
      return { blocks: directed.blocks, changed: [...changed.values()] }
    }
    case 'update':
      return updateBlock(
        defaultRegistry,
        blocks,
        op.id,
        { text: op.text, props: op.props, ...(op.dir === undefined ? {} : { dir: op.dir }) },
        opts.now,
      )
    case 'move':
      return moveBlock(defaultRegistry, blocks, op.id, op.parentId, op.index, {
        maxDepth: opts.maxDepth,
        now: opts.now,
      })
    case 'convert':
      return convertBlock(defaultRegistry, blocks, op.id, op.type, op.props, opts.now)
    case 'delete':
      return deleteBlock(blocks, op.id, opts.now)
    case 'restore':
      return restoreBlock(blocks, op.id, opts.now)
  }
}

/**
 * Apply an ordered op list to one page in ONE transaction: every op sees the tree the previous one
 * left, and a refusal anywhere throws out of the transaction, so the page keeps exactly the tree it
 * had before the request. The answer is the blocks the batch changed.
 */
export function applyPageBlockOps(
  pageId: string,
  ops: readonly PageBlockOp[],
  opts: { maxDepth?: number; now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) => {
    let current: Map<string, Block> = new Map(blocks)
    const changed = new Map<string, Block>()
    for (const op of ops) {
      const result = applyOneBlockOp(current, op, pageId, opts)
      current = result.blocks
      for (const block of result.changed) changed.set(block.id, block)
    }
    return { blocks: current, changed: [...changed.values()] }
  })
}

export function insertPageBlock(
  input: InsertInput,
  opts: { maxDepth?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(input.pageId, opts.db, (blocks) => {
    if (blocks.size >= MAX_PAGE_BLOCKS)
      throw new BlockLimitError('page-full', `a page holds at most ${MAX_PAGE_BLOCKS} blocks`)
    return insertBlock(defaultRegistry, blocks, input, opts.maxDepth)
  })
}

export function movePageBlock(
  pageId: string,
  id: string,
  newParentId: string | null,
  index: number,
  opts: { maxDepth?: number; now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) =>
    moveBlock(defaultRegistry, blocks, id, newParentId, index, opts),
  )
}

export function updatePageBlock(
  pageId: string,
  id: string,
  patch: { text?: Runs; props?: unknown; dir?: 'auto' | 'ltr' | 'rtl' },
  opts: { now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) =>
    updateBlock(defaultRegistry, blocks, id, patch, opts.now),
  )
}

export function convertPageBlock(
  pageId: string,
  id: string,
  type: string,
  props?: unknown,
  opts: { now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) =>
    convertBlock(defaultRegistry, blocks, id, type, props, opts.now),
  )
}

/** Soft delete a block and its subtree with one shared deletedAt (BLK-007). */
export function deletePageBlock(
  pageId: string,
  id: string,
  opts: { now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) => deleteBlock(blocks, id, opts.now))
}

/**
 * Soft delete several blocks in one transaction: either every block goes or none does. An id that
 * an earlier delete in the same call already removed (a descendant) is skipped.
 */
export function deletePageBlocks(
  pageId: string,
  ids: readonly string[],
  opts: { now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) => {
    let current: BlockMap = blocks
    let latest = new Map(blocks)
    const changed = new Map<string, Block>()
    for (const id of new Set(ids)) {
      if (current.get(id)?.deletedAt !== null) continue
      const result = deleteBlock(current, id, opts.now)
      current = result.blocks
      latest = result.blocks
      for (const b of result.changed) changed.set(b.id, b)
    }
    return { blocks: latest, changed: [...changed.values()] }
  })
}

/** Restore several soft deleted blocks in one transaction. A live block is left as it is. */
export function restorePageBlocks(
  pageId: string,
  ids: readonly string[],
  opts: { now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) => {
    let current: BlockMap = blocks
    let latest = new Map(blocks)
    const changed = new Map<string, Block>()
    for (const id of new Set(ids)) {
      const result = restoreBlock(current, id, opts.now)
      current = result.blocks
      latest = result.blocks
      for (const b of result.changed) changed.set(b.id, b)
    }
    return { blocks: latest, changed: [...changed.values()] }
  })
}

/** Restore a soft deleted block with the descendants removed by the same delete. */
export function restorePageBlock(
  pageId: string,
  id: string,
  opts: { now?: number; db?: LearningHubDB } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) => restoreBlock(blocks, id, opts.now))
}

/**
 * Hard delete soft deleted rows deleted before `olderThan`, at most `limit` rows per call. Leaves go
 * first and a row that still has a child is kept, so a partial run never orphans a subtree.
 * Nothing calls this on a schedule in this slice.
 */
export function purgeDeletedBlocks(
  olderThan: number,
  limit = 500,
  db: LearningHubDB = getDb(),
): { removed: number } {
  const cap = Math.max(0, Math.min(Math.floor(limit), 500))
  return withTransaction((tx) => {
    let removed = 0
    while (removed < cap) {
      const result = tx.run(sql`
        DELETE FROM workspace_blocks WHERE rowid IN (
          SELECT b.rowid FROM workspace_blocks b
          WHERE b.deleted_at IS NOT NULL AND b.deleted_at < ${olderThan}
            AND NOT EXISTS (
              SELECT 1 FROM workspace_blocks c WHERE c.page_id = b.page_id AND c.parent_id = b.id
            )
          LIMIT ${cap - removed}
        )`)
      if (result.changes === 0) break
      removed += result.changes
    }
    return { removed }
  }, db)
}

/** Run the core integrity check over every stored row of the page, deleted rows included. */
export function checkPageIntegrity(pageId: string, db: LearningHubDB = getDb()): IntegrityIssue[] {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    migrateLocked(handle, pageId)
    return checkIntegrity(defaultRegistry, loadMap(handle, pageId))
  }, db)
}

function sameRuns(a: Runs, b: Runs): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Give a freshly imported Markdown tree the ids of the previous body (BLK-001.1.2 / R6). A new block
 * keeps an old block's id only when it matches that block on type AND text AND ordinal (its index
 * among the live siblings) and sits under the same parent after remapping. Anything else gets the
 * new id it already has. A block whose parent got a new id never matches, so its children get new
 * ids too; that is the conservative side of the rule. `createdAt` of a kept block is carried over.
 */
export function reuseBlockIds(previous: readonly Block[], next: readonly Block[]): Block[] {
  const oldLive = previous.filter((b) => b.deletedAt === null)
  const oldMap = toBlockMap(oldLive)
  const oldOrdered = new Map<string | null, Block[]>()
  for (const b of oldLive)
    if (!oldOrdered.has(b.parentId)) oldOrdered.set(b.parentId, childrenOf(oldMap, b.parentId))
  const nextMap = toBlockMap(next)
  const taken = new Set<string>()
  // A `^ID` token in the Markdown names a block by id. A new block whose id is already a live id of
  // the previous body is that block (an adopted id), so it keeps the id whatever its text became, and
  // the id is not offered to any other block by the type, text and ordinal rule.
  const adopted = new Set<string>()
  for (const b of next) if (oldMap.has(b.id)) adopted.add(b.id)
  const out: Block[] = []
  const walk = (parentNew: string | null, parentFinal: string | null) => {
    const siblings = childrenOf(nextMap, parentNew)
    siblings.forEach((block, ordinal) => {
      const explicit = adopted.has(block.id) && !taken.has(block.id)
      const candidate = explicit ? oldMap.get(block.id) : oldOrdered.get(parentFinal)?.[ordinal]
      const keep =
        candidate !== undefined &&
        !taken.has(candidate.id) &&
        (explicit ||
          (!adopted.has(candidate.id) &&
            candidate.type === block.type &&
            sameRuns(candidate.text, block.text)))
      const id = keep ? candidate.id : block.id
      if (keep) taken.add(id)
      out.push({
        ...block,
        id,
        parentId: parentFinal,
        createdAt: keep ? candidate.createdAt : block.createdAt,
      })
      walk(block.id, id)
    })
  }
  walk(null, null)
  return out
}

/**
 * Checklist blocks (spec 06.97). A checklist is one `checklist` block whose children are `to_do`
 * items, so these three calls are the whole write path a tick needs and each one writes only the
 * blocks it changed: one press is one row update, which is one undo step.
 */

/** Append one item at the end of the checklist. Refused with `checklist-full` at 100 items. */
export function appendChecklistPageItem(
  pageId: string,
  input: { id: string; checklistId: string; text?: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) =>
    appendChecklistItem(defaultRegistry, blocks, {
      id: input.id,
      pageId,
      checklistId: input.checklistId,
      text: input.text === undefined ? undefined : textToRuns(input.text),
      now: opts.now,
    }),
  )
}

/** Tick or untick one item. */
export function setChecklistPageItemChecked(
  pageId: string,
  itemId: string,
  checked: boolean,
  opts: { db?: LearningHubDB; now?: number } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) =>
    setChecklistItemChecked(defaultRegistry, blocks, itemId, checked, opts.now),
  )
}

/** Drag or arrow-key reorder: the item stays inside its own checklist (DSG-9703 rule 6). */
export function moveChecklistPageItem(
  pageId: string,
  itemId: string,
  toIndex: number,
  opts: { db?: LearningHubDB; now?: number } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) =>
    moveChecklistItem(defaultRegistry, blocks, { itemId, toIndex, now: opts.now }),
  )
}

/** Flip one item's tick, which is what a press on its box does. */
export function toggleChecklistPageItem(
  pageId: string,
  itemId: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): Block[] {
  return applyOp(pageId, opts.db, (blocks) =>
    toggleChecklistItem(defaultRegistry, blocks, itemId, opts.now),
  )
}

/**
 * Return in an item: the next item is inserted directly after it, and an empty item ends the list
 * with nothing written. The outcome carries the new item's id so the caller can put the cursor in it.
 */
export function enterChecklistPageItem(
  pageId: string,
  input: { itemId: string; id: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): { changed: Block[]; nextItemId: string | null } {
  let nextItemId: string | null = null
  const changed = applyOp(pageId, opts.db, (blocks) => {
    const outcome = checklistEnter(defaultRegistry, blocks, {
      itemId: input.itemId,
      newItemId: input.id,
      now: opts.now,
    })
    if (outcome.kind === 'end') return { blocks: new Map(blocks), changed: [] }
    nextItemId = outcome.itemId
    return outcome.result
  })
  return { changed, nextItemId }
}

/** Copy within one workspace. Both page checks and the tree write share a transaction. */
export function copyStoredPageBlock(
  workspaceId: string,
  sourcePageId: string,
  rootId: string,
  targetPageId: string,
  opts: { db?: LearningHubDB; newId: () => string },
): { changed: Block[]; rootId: string } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const sourcePage = handle
      .select()
      .from(workspacePages)
      .where(eq(workspacePages.id, sourcePageId))
      .get()
    const targetPage = handle
      .select()
      .from(workspacePages)
      .where(eq(workspacePages.id, targetPageId))
      .get()
    if (
      !sourcePage ||
      !targetPage ||
      sourcePage.workspaceId !== workspaceId ||
      targetPage.workspaceId !== workspaceId ||
      sourcePage.deletedAt !== null ||
      targetPage.deletedAt !== null
    )
      throw new BlockOpError('not-found', 'Page not found')
    if (targetPage.locked) throw new BlockOpError('nest-denied', 'This page cannot be edited')
    const imported = handle
      .select()
      .from(workspacePageAliases)
      .where(eq(workspacePageAliases.pageId, targetPageId))
      .all()
      .some((alias) => alias.legacyNoteId !== null)
    if (imported) throw new BlockOpError('nest-denied', 'Imported note snapshots cannot be edited')
    const source = toBlockMap(getPageTree(sourcePageId, { db: handle }))
    let copiedRoot = ''
    const changed = applyOp(targetPageId, handle, (target) => {
      const result = copyBlockTree(defaultRegistry, source, target, {
        rootId,
        targetPageId,
        newId: opts.newId,
      })
      if (result.blocks.size > MAX_PAGE_BLOCKS)
        throw new BlockLimitError('page-full', 'This page is full')
      copiedRoot = result.rootId
      return result
    })
    return { changed, rootId: copiedRoot }
  }, opts.db)
}

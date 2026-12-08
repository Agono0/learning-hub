import { setPageArchived } from '@learning-hub/core/pages/archive'
import { toPlainText } from '@learning-hub/core/blocks/text'
import { and, eq } from 'drizzle-orm'
import {
  defaultRegistry,
  newBlockId,
  toBlockMap,
  exportMarkdown,
  importMarkdown,
  serializeBlock,
} from '@learning-hub/core/blocks/index'
import {
  createPage,
  linkMentionInRuns,
  PageError,
  pageAnchors,
  movePage,
  patchPage,
  expiredPageTrash,
  listPageTrash,
  restorePage,
  trashedPageNotice,
  trashPage,
  pageInWorkspace,
  type Page,
  type PageChange,
  type PagePatch,
  type PageKind,
} from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import { computeRecordNaturalKey } from '../sync'
import { recordDeletionTombstone } from './sync-meta'
import { reclaimBlobsForHashes } from './orphan-blobs'
import { filesOnlyPurgedPagesNamed, retireFileRows } from './page-purge-assets'
import { appendEvent } from './webhooks'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import {
  pageSearchIndex,
  workspaceFiles,
  workspacePages,
  workspacePageBodies,
  workspacePageAliases,
} from '../schema'
import { withTransaction } from '../transaction'
import { assertStoredWorkspace } from './workspaces'
import { rebuildWorkspacePageLinks, storedPageBacklinks } from './page-links'
import { renameLinksInWorkspace } from './page-graph'
import { reindexPageTags } from './note-tag-index'
import { getPageTree, invalidatePageBlocks, readPageBlocks, reuseBlockIds } from './blocks'
import { orphanCommentThreadsForMissingBlocks } from './comments'
import {
  readHistoryVersion,
  recordPageBodySnapshot,
  pinRestoredVersionIfOld,
  recordPageRestore,
  snapshotProps,
} from './page-history'
import {
  diffVersions,
  restoreSelectedBlocks,
  type StoredBlock,
} from '@learning-hub/core/history/index'

function pageMap(db: LearningHubDB, workspaceId: string) {
  assertStoredWorkspace(workspaceId, db)
  return new Map<string, Page>(
    db
      .select()
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .all()
      .map((p) => [p.id, p]),
  )
}
function save(db: LearningHubDB, change: PageChange) {
  for (const page of change.changed) {
    // The conflict target is the page id alone, so an id that already belongs to another
    // workspace would take that row with it. Refuse, and hold the update to the row's own scope.
    assertScopeHeld(db, {
      table: workspacePages,
      tableName: 'workspace_pages',
      key: eq(workspacePages.id, page.id),
      column: workspacePages.workspaceId,
      expected: page.workspaceId,
    })
    db.insert(workspacePages)
      .values(page)
      .onConflictDoUpdate({
        target: workspacePages.id,
        set: page,
        setWhere: scopeHeld(workspacePages.workspaceId, page.workspaceId),
      })
      .run()
  }
}
/**
 * The owner is written after the row exists: the core page model has no owner field, and a page
 * created without one stays NULL, which means workspace-owned rather than unknown.
 */
function setPageOwner(db: LearningHubDB, pageId: string, ownerPrincipalId: string | null) {
  db.update(workspacePages).set({ ownerPrincipalId }).where(eq(workspacePages.id, pageId)).run()
}
export function listStoredPages(
  workspaceId: string,
  includeDeleted = false,
  db: LearningHubDB = getDb(),
) {
  return [...pageMap(db, workspaceId).values()].filter(
    (p) => includeDeleted || p.deletedAt === null,
  )
}
/**
 * The trash of one workspace (PGS-004): one entry per deletion operation, newest first, with the
 * days left and where a restore would land. Listing never deletes anything.
 */
export function listStoredPageTrash(
  workspaceId: string,
  nowMs: number = Date.now(),
  query = '',
  db: LearningHubDB = getDb(),
) {
  return listPageTrash(pageMap(db, workspaceId), workspaceId, nowMs, query)
}

type Raw = LearningHubDB['$client']
type FkRow = { table: string; from: string; to: string | null }

/** Tables that reference `table`, with the referencing and referenced columns. */
function referencing(raw: Raw, table: string): { child: string; from: string; to: string }[] {
  const out: { child: string; from: string; to: string }[] = []
  const names = raw
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[]
  const pk = (raw.pragma(`table_info("${table}")`) as { name: string; pk: number }[]).find(
    (c) => c.pk === 1,
  )?.name
  for (const { name } of names) {
    const fks = raw.pragma(`foreign_key_list("${name}")`) as FkRow[]
    for (const fk of fks) {
      if (fk.table !== table) continue
      const to = fk.to ?? pk
      if (to) out.push({ child: name, from: fk.from, to })
    }
  }
  return out
}

/**
 * Delete rows of `table` where `column` is in `keys`, children first: every table with a foreign key
 * into the rows is cleared the same way before the rows go. SQLite enforces the keys, so a table this
 * walk missed would fail the whole transaction rather than leave a dangling reference.
 */
function deleteWithDependents(raw: Raw, table: string, column: string, keys: unknown[], depth = 0) {
  if (keys.length === 0) return
  if (depth > 8) throw new Error(`page purge: reference chain through ${table} is too deep`)
  const marks = keys.map(() => '?').join(',')
  for (const { child, from, to } of referencing(raw, table)) {
    const parents = raw
      .prepare(`SELECT "${to}" AS k FROM "${table}" WHERE "${column}" IN (${marks})`)
      .all(...keys) as { k: unknown }[]
    const ks = parents.map((r) => r.k).filter((k) => k !== null)
    if (ks.length === 0) continue
    deleteWithDependents(raw, child, from, ks, depth + 1)
  }
  raw.prepare(`DELETE FROM "${table}" WHERE "${column}" IN (${marks})`).run(...keys)
}

/**
 * The page-id columns the dependent walk cannot reach (#3849).
 *
 * `deleteWithDependents` follows SQLite's own foreign keys, so a table that declares
 * `.references(() => workspacePages.id)` is cleared without a line here. These columns hold a page id
 * with no foreign key behind them, so before this list existed the page row went and they stayed
 * behind: a deleted page kept its share links, its published tokens, its slugs, its relations and its
 * place in the ink tables.
 *
 * The list is deliberately explicit rather than derived. A column added to the schema tomorrow will
 * not appear here, which is why `page-id-columns.test.ts` fails until it does: every column named like
 * a page id has to be either foreign-keyed, in this list, or in `PAGE_ID_COLUMNS_UNDECIDED`.
 *
 * That last list is not a to-do. Those columns belong to records whose value is that they outlive the
 * page (audit, purge history, moderation reports, approvals, the collaboration log) or to a product
 * question (a site's root page), so the purge leaves them alone on purpose until someone decides what
 * the record is for.
 */
export const PAGE_ID_COLUMNS_WITHOUT_FK: readonly { table: string; column: string }[] = [
  { table: 'access_grants', column: 'page_id' },
  { table: 'access_links', column: 'page_id' },
  { table: 'link_index_rows', column: 'page_id' },
  { table: 'mention_ignores', column: 'source_page_id' },
  { table: 'mention_ignores', column: 'target_page_id' },
  { table: 'nav_pins', column: 'page_id' },
  { table: 'page_approval_requests', column: 'page_id' },
  { table: 'page_freshness', column: 'page_id' },
  { table: 'page_grant_changes', column: 'page_id' },
  { table: 'page_learning_plans', column: 'target_page_id' },
  { table: 'page_link_annotations', column: 'page_id' },
  { table: 'page_link_annotations', column: 'target_page_id' },
  { table: 'page_relations', column: 'page_id' },
  { table: 'page_search_index', column: 'page_id' },
  { table: 'page_seen_state', column: 'page_id' },
  { table: 'page_slugs', column: 'page_id' },
  { table: 'page_status', column: 'page_id' },
  { table: 'page_template_applications', column: 'page_id' },
  { table: 'page_text_layers', column: 'page_id' },
  { table: 'presence_sessions', column: 'page_id' },
  { table: 'published_page_tokens', column: 'page_id' },
  { table: 'published_pages', column: 'page_id' },
  { table: 'related_hidden', column: 'page_id' },
  { table: 'share_links', column: 'page_id' },
  { table: 'synthesis_dismissals', column: 'from_page_id' },
  { table: 'synthesis_dismissals', column: 'to_page_id' },
  { table: 'workspace_page_links', column: 'target_page_id' },
]

/**
 * See `PAGE_ID_COLUMNS_WITHOUT_FK`: records that must outlive the page, and open product questions.
 * The ink tables used to be here and are now cleared by `deletePageInk`, listed in
 * `PAGE_ID_COLUMNS_INK` (#3849).
 */
export const PAGE_ID_COLUMNS_UNDECIDED: readonly { table: string; column: string }[] = [
  { table: 'collab_ops', column: 'page_id' },
  { table: 'collab_seeds', column: 'page_id' },
  { table: 'collab_sessions', column: 'page_id' },
  { table: 'history_purges', column: 'page_id' },
  { table: 'history_restores', column: 'page_id' },
  { table: 'link_index_quarantine', column: 'page_id' },
  { table: 'page_audit_log', column: 'page_id' },
  { table: 'page_block_edits', column: 'page_id' },
  { table: 'page_reports', column: 'page_id' },
  { table: 'page_turn_ins', column: 'page_id' },
  { table: 'peer_review_rounds', column: 'page_id' },
  { table: 'review_approvals', column: 'page_id' },
  { table: 'review_requests', column: 'page_id' },
  { table: 'review_rules', column: 'page_id' },
  { table: 'site_pages', column: 'counterpart_page_id' },
  { table: 'site_pages', column: 'page_id' },
  { table: 'sites', column: 'root_page_id' },
]

/**
 * The ink tables, which key a page as `page_key` = `${ownerType}:${ownerId}:${pageNo}`
 * (`packages/db/src/repos/ink.ts` `pageKeyOf`) rather than by the id alone (#3849).
 *
 * `page_key IN (<page id>)` matches nothing, and the column that does hold the id, `owner_id`, is
 * shared with every other ink owner - a note, a source, a document, a review - so deleting by it
 * would take another owner's ink whose id happened to match. The purge therefore reads the keys of
 * the pages going, scoped to `owner_type = 'page'`, and clears by that string.
 */
export const PAGE_ID_COLUMNS_INK: readonly { table: string; column: string }[] = [
  { table: 'ink_pages', column: 'page_key' },
  { table: 'ink_recognized_pages', column: 'page_key' },
  { table: 'ink_regions', column: 'page_key' },
  { table: 'ink_strokes', column: 'page_key' },
]

/**
 * The ink tables a purge has to tombstone: the three that carry a sync merge key
 * (`packages/db/src/sync.ts` `computeRecordNaturalKey`: `page:<page_key>`,
 * `page:<page_key>:stroke:<stroke_key>`, `page:<page_key>:region:<region_key>`). They are enrolled in
 * synchronization, so a row removed here without a tombstone comes back on the next merge from a peer
 * that still holds it - and comes back as ink for a page that no longer exists (#5080).
 */
const INK_TABLES_WITH_SYNC_KEY = ['ink_pages', 'ink_strokes', 'ink_regions'] as const

/**
 * Record a deletion tombstone for every ink row the purge is about to remove, keyed exactly as the
 * merge keys it (`computeRecordNaturalKey`), so the tombstone is the one a peer's merge reads.
 * `ink_recognized_pages` has no merge key and gets none: a tombstone it could not match is noise.
 */
function tombstonePageInk(raw: Raw, inkKeys: readonly string[]): void {
  const marks = inkKeys.map(() => '?').join(',')
  for (const table of INK_TABLES_WITH_SYNC_KEY) {
    const exists = raw
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(table)
    if (!exists) continue
    const rows = raw
      .prepare(`SELECT * FROM "${table}" WHERE page_key IN (${marks})`)
      .all(...inkKeys) as Record<string, unknown>[]
    for (const row of rows) {
      const key = computeRecordNaturalKey(table, row)
      if (key) recordDeletionTombstone(table, key, raw)
    }
  }
}

/**
 * Clear the ink of the pages going, by the key those tables actually use.
 *
 * The child tables are found rather than listed: every ink table with a `page_key` column is cleared
 * for the keys, then `ink_pages` itself. A table added under the ink prefix later is covered without
 * an edit here, which is the reason the page-id list needs a test and this one does not.
 */
function deletePageInk(raw: Raw, keys: readonly string[]) {
  if (keys.length === 0) return
  const present = raw
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'ink_pages'")
    .get()
  if (!present) return
  const marks = keys.map(() => '?').join(',')
  const inkKeys = (
    raw
      .prepare(
        `SELECT page_key AS k FROM ink_pages WHERE owner_type = 'page' AND owner_id IN (${marks})`,
      )
      .all(...keys) as { k: string }[]
  ).map((row) => row.k)
  if (inkKeys.length === 0) return
  // Before the rows go, in the same transaction: a purge is final here, and a peer that still holds
  // this ink has to be told (#5080).
  tombstonePageInk(raw, inkKeys)
  const keyMarks = inkKeys.map(() => '?').join(',')
  const others = raw
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'ink_%' AND name <> 'ink_pages'",
    )
    .all() as { name: string }[]
  for (const { name } of others) {
    const columns = raw.pragma(`table_info("${name}")`) as { name: string }[]
    if (!columns.some((column) => column.name === 'page_key')) continue
    raw.prepare(`DELETE FROM "${name}" WHERE page_key IN (${keyMarks})`).run(...inkKeys)
  }
  raw.prepare(`DELETE FROM ink_pages WHERE page_key IN (${keyMarks})`).run(...inkKeys)
}

/** Delete the page-id rows the dependent walk cannot see, for the pages going in this transaction. */
function deletePageIdColumns(raw: Raw, keys: readonly string[]) {
  const marks = keys.map(() => '?').join(',')
  for (const { table, column } of PAGE_ID_COLUMNS_WITHOUT_FK) {
    const exists = raw
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(table)
    if (!exists) continue
    raw.prepare(`DELETE FROM "${table}" WHERE "${column}" IN (${marks})`).run(...keys)
  }
}

/**
 * Remove these pages for good: their ink, the page-id columns the foreign-key walk cannot reach, every
 * row that points at them, and the page rows themselves, in chunks so a two-hundred page purge stays
 * inside SQLite's parameter limit.
 *
 * Exported because a restore that honours a purge has to take a page back out again by the same route
 * (#6092). A page deleted by a purge and a page dropped from a restored backup must not differ in
 * what they leave behind, and the only way to guarantee that is one function.
 */
export function removePageRows(raw: Raw, ids: readonly string[]): void {
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200)
    deletePageInk(raw, chunk)
    deletePageIdColumns(raw, chunk)
    deleteWithDependents(raw, 'workspace_pages', 'id', chunk)
  }
}

/**
 * Permanently delete whole deletion operations from a workspace's trash (PGS-004 rule 3 and 5), with
 * every row that points at their pages, and the assets those pages were the only ones naming: a
 * vault file no other page or canvas needs is retired with them, and its bytes go once nothing live
 * names them. Only pages that are in trash and carry one of the named operation ids go; a live page,
 * another workspace's page and an unknown id are never touched. One transaction: a failure leaves
 * the trash as it was. Returns the page ids removed.
 *
 * The purge is final, and final without a tombstone of its own (#5903). The one record that outlives
 * the page on purpose is the collaboration op log (`collab_ops.page_id` sits in
 * `PAGE_ID_COLUMNS_UNDECIDED`), and a peer that still holds those ops cannot rebuild the page from
 * them: `POST /api/collab/ops` resolves the page before it appends, so a push for a purged page is a
 * 404, and no path in this tree creates a `workspace_pages` row out of a peer's ops.
 * `apps/web/tests/page-purge-sync-finality.test.ts` pins that. A backup restore or a workspace
 * transfer does create page rows from stored data, and that is a different question.
 */
export function purgeStoredPageOperations(
  workspaceId: string,
  operationIds: readonly string[],
  db: LearningHubDB = getDb(),
): string[] {
  const ops = new Set(operationIds)
  if (ops.size === 0) return []
  const going = [...pageMap(db, workspaceId).values()].filter(
    (p) => p.deletedAt !== null && p.deletedRootId !== null && ops.has(p.deletedRootId),
  )
  const ids = going.map((p) => p.id)
  if (ids.length === 0) return []
  // Read the references before the rows go: which vault files these pages named, and whether any
  // other page or canvas in the workspace still needs them.
  const { fileIds } = filesOnlyPurgedPagesNamed(workspaceId, ids, db)
  const purgedAt = new Date().toISOString()
  let hashes: string[] = []
  db.$client
    .transaction(() => {
      // The ledger that makes a purge survive a restore (#6092). It is written in the same
      // transaction as the deletes, so the install either holds both the marker and the removed rows
      // or neither, and the title goes in with it because the row that carries it is about to be
      // gone - it is the only handle a restore under new ids can report a match on.
      const mark = db.$client.prepare(
        `INSERT INTO "page_purges" ("workspace_id", "page_id", "title", "operation_id", "purged_at")
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT ("workspace_id", "page_id") DO UPDATE SET
           "title" = excluded."title",
           "operation_id" = excluded."operation_id",
           "purged_at" = excluded."purged_at"`,
      )
      for (const page of going)
        mark.run(workspaceId, page.id, page.title, page.deletedRootId, purgedAt)
      removePageRows(db.$client, ids)
      hashes = retireFileRows(workspaceId, fileIds, db.$client)
    })
    .immediate()
  // After the commit: the blob reclaim owns its own transaction and the byte deletion, so a purge
  // that failed above leaves every byte where it was.
  reclaimBlobsForHashes(hashes, db)
  // PGS-004 rule 5 names this event and nothing emitted it (#3844). One event per purge, carrying
  // every operation the call took: emptying a trash of two hundred deletions is one purge, and two
  // hundred events would describe the same fact once each. Emitted after the commit, so a listener
  // that reads the tree sees the pages gone rather than mid-delete.
  appendEvent(
    {
      workspaceId,
      type: 'page.purged',
      data: {
        operationIds: [...ops],
        pageIds: ids,
        pages: ids.length,
        filesRetired: hashes.length,
      },
    },
    db,
  )
  return ids
}

/** The daily purge for one workspace: every deletion past the 30-day window, or with a corrupt stamp. */
export function purgeExpiredStoredPageTrash(
  workspaceId: string,
  nowMs: number = Date.now(),
  db: LearningHubDB = getDb(),
): number {
  const expired = expiredPageTrash(listStoredPageTrash(workspaceId, nowMs, '', db))
  return purgeStoredPageOperations(
    workspaceId,
    expired.map((e) => e.operationId),
    db,
  ).length
}

/** What a link to a trashed page resolves to, or null when the page is live or unknown (rule 4). */
export function storedTrashedPageNotice(
  pageId: string,
  workspaceId: string,
  nowMs: number = Date.now(),
  db: LearningHubDB = getDb(),
) {
  return trashedPageNotice(pageMap(db, workspaceId), pageId, workspaceId, nowMs)
}

/** Workspace scope is validated before title matching; deleted rows are never returned. */
export function searchStoredPages(workspaceId: string, query: string, db: LearningHubDB = getDb()) {
  if (typeof query !== 'string' || query.length > 4096)
    throw new PageError('invalid_query', 'Page search must fit within 4096 characters')
  const term = query.trim().normalize('NFC').toLocaleLowerCase()
  return listStoredPages(workspaceId, false, db)
    .filter((p) => p.title.normalize('NFC').toLocaleLowerCase().includes(term))
    .slice(0, 200)
}
/**
 * Does this page id exist at all? The access route asks about a page from inside a workspace, and
 * the page itself lives in a page workspace, so the route cannot name that workspace to look it up.
 * A page that does not exist answers no role, which is a 404 rather than a workspace-level answer.
 */
export function pageExists(pageId: string, db: LearningHubDB = getDb()): boolean {
  const row = db
    .select({ id: workspacePages.id })
    .from(workspacePages)
    .where(eq(workspacePages.id, pageId))
    .get()
  return row !== undefined
}

/**
 * The workspace a page lives in, or null when no page has that id.
 *
 * `pageExists` answers whether a page is there; this answers where it is, which is what a route
 * that names a page from a workspace-level screen needs: what a caller may do with the page is
 * decided by grants written in the page's own workspace, and the workspace the screen names is
 * not necessarily that one.
 */
export function pageWorkspaceIdOf(pageId: string, db: LearningHubDB = getDb()): string | null {
  const workspaceOf = (id: string) =>
    db
      .select({ workspaceId: workspacePages.workspaceId })
      .from(workspacePages)
      .where(eq(workspacePages.id, id))
      .get()?.workspaceId ?? null
  const direct = workspaceOf(pageId)
  if (direct !== null) return direct
  const alias = db
    .select({ pageId: workspacePageAliases.pageId })
    .from(workspacePageAliases)
    .where(eq(workspacePageAliases.alias, pageId))
    .get()
  return alias ? workspaceOf(alias.pageId) : null
}

/**
 * One page with its body and its backlinks. `opts.readerId` is the person the answer is for: the
 * backlink list is filtered to the source pages they may open, so a shared workspace never names a
 * page the reader cannot see (PRM-037 rule 1). With no reader the list is EMPTY. A caller that answers
 * nobody and needs the raw rows (an export, a test) passes `unfilteredBacklinks: true`.
 */
export function getStoredPage(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
  opts: { readerId?: string; nowMs?: number; unfilteredBacklinks?: true } = {},
) {
  const pages = pageMap(db, workspaceId)
  let resolved = id
  if (!pages.has(resolved)) {
    const alias = db
      .select()
      .from(workspacePageAliases)
      .where(
        and(eq(workspacePageAliases.workspaceId, workspaceId), eq(workspacePageAliases.alias, id)),
      )
      .get()
    if (alias) resolved = alias.pageId
  }
  const page = pageInWorkspace(pages, resolved, workspaceId, true)
  const row = db
    .select()
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, page.id))
    .get()
  let markdown = '',
    bodyError: string | null = null
  try {
    if (!row || !Array.isArray(row.blocks)) bodyError = 'Page body is unavailable'
    else
      markdown = exportMarkdown(
        defaultRegistry,
        // Reads the block rows, copying the JSON body into rows first if this page has none yet.
        toBlockMap(getPageTree(page.id, { includeDeleted: true, db })),
      )
  } catch {
    bodyError = 'Page body could not be read'
  }
  const alias = db
    .select()
    .from(workspacePageAliases)
    .where(
      and(
        eq(workspacePageAliases.workspaceId, workspaceId),
        eq(workspacePageAliases.pageId, page.id),
      ),
    )
    .all()
    .find((a) => a.legacyNoteId !== null)
  return {
    page,
    markdown,
    bodyError,
    legacyContent: row?.legacyContent ?? null,
    legacyNoteId: alias?.legacyNoteId ?? null,
    // Fail closed: with no named reader the list is empty. Only a caller that answers nobody and
    // says so (`unfilteredBacklinks`, an export or a test) gets the raw rows, so a new caller
    // cannot leak a source page's title by forgetting the reader.
    backlinks:
      opts.readerId !== undefined || opts.unfilteredBacklinks
        ? storedPageBacklinks(page.id, workspaceId, db, opts)
        : [],
  }
}
/** Headings and text blocks a link to this page can point at (read only). */
export function storedPageAnchors(id: string, workspaceId: string, db: LearningHubDB = getDb()) {
  const pages = pageMap(db, workspaceId)
  const page = pageInWorkspace(pages, id, workspaceId, false)
  return pageAnchors(getPageTree(page.id, { db }), page.id)
}
/**
 * The live text blocks of one page, in reading order, each with its id.
 *
 * A caller that has to name a block (the reanchor search does) cannot work from `markdown`: the
 * offsets it finds there belong to the page's whole text and no block owns them.
 */
export function storedPageBlockTexts(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): { blockId: string; text: string }[] {
  const pages = pageMap(db, workspaceId)
  const page = pageInWorkspace(pages, id, workspaceId, false)
  return getPageTree(page.id, { db })
    .filter((b) => b.pageId === page.id && b.deletedAt === null)
    .map((b) => ({ blockId: b.id, text: toPlainText(b.text).replace(/\s+/g, ' ').trim() }))
    .filter((b) => b.text !== '')
}

export function createStoredPage(
  input: {
    workspaceId: string
    id?: string
    parentId?: string | null
    title?: string
    markdown?: string
    kind?: PageKind
    properties?: Record<string, unknown>
    ownerPrincipalId?: string | null
  },
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const change = createPage(pageMap(handle, input.workspaceId), input)
    save(handle, change)
    const page = change.changed[0]
    if (input.ownerPrincipalId) setPageOwner(handle, page.id, input.ownerPrincipalId)
    const blocks = importMarkdown(defaultRegistry, input.markdown ?? '', {
      pageId: page.id,
      newId: newBlockId,
    }).blocks
    tx.insert(workspacePageBodies)
      .values({ pageId: page.id, blocks: blocks.map(serializeBlock), updatedAt: page.updatedAt })
      .run()
    invalidatePageBlocks(handle, page.id)
    rebuildWorkspacePageLinks(handle, input.workspaceId)
    reindexPageTags(handle, input.workspaceId, page.id)
    return page
  }, db)
}

/**
 * "Create page" on an unresolved link: the link text becomes a new page and the mention in the
 * source block becomes a link to it, in one transaction. A locked source page, an imported
 * snapshot, a title a live page already uses, or a block whose text moved since the link was drawn
 * all change nothing, so a refusal never leaves a half-created page behind.
 */
export function createStoredPageFromLink(
  workspaceId: string,
  input: {
    title: string
    blockId: string
    index: number
    match: string
    parentId?: string | null
    ownerPrincipalId?: string | null
  },
  db: LearningHubDB = getDb(),
): { page: Page; sourcePageId: string } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const title = input.title.trim()
    if (!title) throw new PageError('invalid_title', 'A page title is required')
    const pages = pageMap(handle, workspaceId)
    const live = [...pages.values()].filter((p) => p.deletedAt === null)
    const key = (value: string) => value.trim().normalize('NFC').toLocaleLowerCase()
    if (live.some((p) => key(p.title) === key(title)))
      throw new PageError('already_exists', 'A page with that title already exists')
    const source = live
      .map((page) => ({
        page,
        block: readPageBlocks(page.id, handle).find(
          (b) => b.id === input.blockId && b.deletedAt === null,
        ),
      }))
      .find((x) => x.block !== undefined)
    if (!source?.block)
      throw new PageError('stale_mention', 'That text has changed; reload the links')
    if (source.page.locked)
      throw new PageError('locked', 'Page or an ancestor is locked or unavailable')
    const imported = handle
      .select()
      .from(workspacePageAliases)
      .where(
        and(
          eq(workspacePageAliases.workspaceId, workspaceId),
          eq(workspacePageAliases.pageId, source.page.id),
        ),
      )
      .all()
      .some((a) => a.legacyNoteId !== null)
    if (imported) throw new PageError('read_only_snapshot', 'Imported note snapshots are read-only')
    const text = linkMentionInRuns(source.block.text, input.index, input.match, {
      pageId: 'pending',
      title,
    })
    if (!text) throw new PageError('stale_mention', 'That text has changed; reload the links')
    const change = createPage(pages, {
      workspaceId,
      title,
      parentId: input.parentId ?? null,
    })
    save(handle, change)
    const page = change.changed[0]
    if (input.ownerPrincipalId) setPageOwner(handle, page.id, input.ownerPrincipalId)
    handle
      .insert(workspacePageBodies)
      .values({ pageId: page.id, blocks: [], updatedAt: page.updatedAt })
      .run()
    invalidatePageBlocks(handle, page.id)
    const linked = linkMentionInRuns(source.block.text, input.index, input.match, {
      pageId: page.id,
      title: page.title,
    })
    if (!linked) throw new PageError('stale_mention', 'That text has changed; reload the links')
    const now = Date.now()
    const previous = readPageBlocks(source.page.id, handle)
    const blocks = previous
      .map((b) => (b.id === source.block!.id ? { ...b, text: linked, updatedAt: now } : b))
      .map(serializeBlock)
    handle
      .insert(workspacePageBodies)
      .values({ pageId: source.page.id, blocks, updatedAt: now })
      .onConflictDoUpdate({
        target: workspacePageBodies.pageId,
        set: { blocks, updatedAt: now },
      })
      .run()
    invalidatePageBlocks(handle, source.page.id)
    recordPageBodySnapshot(handle, {
      pageId: source.page.id,
      previous: previous.map(serializeBlock) as StoredBlock[],
      previousProps: snapshotProps(source.page),
      blocks: blocks as StoredBlock[],
      props: snapshotProps(source.page),
      now,
    })
    rebuildWorkspacePageLinks(handle, workspaceId)
    reindexPageTags(handle, workspaceId, source.page.id)
    reindexPageTags(handle, workspaceId, page.id)
    return { page, sourcePageId: source.page.id }
  }, db)
}
export function updateStoredPage(
  id: string,
  workspaceId: string,
  input: PagePatch & { markdown?: string },
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const { markdown, ...metadata } = input
    // Imported snapshots stay read-only. The legacy note remains authoritative.
    const imported = tx
      .select()
      .from(workspacePageAliases)
      .where(
        and(eq(workspacePageAliases.workspaceId, workspaceId), eq(workspacePageAliases.pageId, id)),
      )
      .all()
      .some((a) => a.legacyNoteId !== null)
    if (imported)
      throw new PageError(
        'read_only_snapshot',
        'Imported note snapshots are read-only; edit the original note',
      )
    const pages = pageMap(handle, workspaceId)
    // Body edits must pass the lock check before an accompanying unlock is applied.
    if (markdown !== undefined) patchPage(pages, id, workspaceId, {})
    const change = patchPage(pages, id, workspaceId, metadata)
    save(handle, change)
    const before = pages.get(id)
    if (before && change.changed[0] && before.title !== change.changed[0].title)
      // Links written by the old title follow the new one, in this same transaction.
      renameLinksInWorkspace(
        handle,
        workspaceId,
        id,
        before.title,
        change.changed[0].title,
        Date.now(),
      )
    if (markdown !== undefined) {
      // A Markdown save keeps the id of every block that is unchanged (same type, text and ordinal),
      // so workspace_page_links.source_block_id and block permalinks survive an edit.
      const imported = importMarkdown(defaultRegistry, markdown, {
        pageId: id,
        newId: newBlockId,
      }).blocks
      const previous = readPageBlocks(id, handle)
      const blocks = reuseBlockIds(previous, imported).map(serializeBlock)
      tx.insert(workspacePageBodies)
        .values({ pageId: id, blocks, updatedAt: Date.now() })
        .onConflictDoUpdate({
          target: workspacePageBodies.pageId,
          set: { blocks, updatedAt: Date.now() },
        })
        .run()
      invalidatePageBlocks(handle, id)
      // Page history (bundle 6a): one version per body-changing save, in this same transaction.
      recordPageBodySnapshot(handle, {
        pageId: id,
        previous: previous.map(serializeBlock) as StoredBlock[],
        previousProps: snapshotProps(pages.get(id)!),
        blocks: blocks as StoredBlock[],
        props: snapshotProps(change.changed[0]),
        now: Date.now(),
      })
    }
    rebuildWorkspacePageLinks(handle, workspaceId)
    reindexPageTags(handle, workspaceId, id)
    return change.changed[0]
  }, db)
}
/**
 * Write a stored version back as the page: body, title, icon, cover and properties. Locked, parent
 * and position are never touched. A trashed page is restored from the trash first. The whole
 * restore is one transaction, and the pre-restore body is kept as its own version when it differs
 * from the latest one. Imported legacy notes stay read-only.
 */
export function restoreStoredPageVersion(
  id: string,
  workspaceId: string,
  version: number,
  db: LearningHubDB = getDb(),
  options: { blockIds?: readonly string[] } = {},
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const imported = tx
      .select()
      .from(workspacePageAliases)
      .where(
        and(eq(workspacePageAliases.workspaceId, workspaceId), eq(workspacePageAliases.pageId, id)),
      )
      .all()
      .some((a) => a.legacyNoteId !== null)
    if (imported)
      throw new PageError(
        'read_only_snapshot',
        'Imported note snapshots are read-only; edit the original note',
      )
    let pages = pageMap(handle, workspaceId)
    const existing = pageInWorkspace(pages, id, workspaceId, true)
    const target = readHistoryVersion(handle, id, version)
    let restoredFromTrash = false
    let missingParentId: string | null = null
    if (existing.deletedAt !== null) {
      const trashChange = restorePage(pages, id, workspaceId)
      save(handle, trashChange)
      restoredFromTrash = true
      missingParentId = trashChange.missingParentId
      pages = pageMap(handle, workspaceId)
    }
    const before = pages.get(id)!
    const previous = readPageBlocks(id, handle).map(serializeBlock) as StoredBlock[]
    // Replace semantics: the four page fields come from the version. A locked page throws here.
    // A block-scoped restore keeps the page's own title, icon, cover and properties.
    const scoped = options.blockIds !== undefined
    const pageFields = scoped ? snapshotProps(before) : target.props
    const change = patchPage(pages, id, workspaceId, {
      title: pageFields.title,
      icon: pageFields.icon,
      cover: pageFields.cover,
      properties: pageFields.properties,
    })
    save(handle, change)
    const now = Date.now()
    // A version outside the age window is pinned first, so no sweep below can delete it.
    const pinned = pinRestoredVersionIfOld(handle, id, target.version, now)
    // Keep what is being replaced, even when the latest version was written a moment ago.
    recordPageBodySnapshot(handle, {
      pageId: id,
      previous,
      previousProps: snapshotProps(before),
      blocks: previous,
      props: snapshotProps(before),
      now,
      collapse: false,
    })
    const partial = scoped
      ? restoreSelectedBlocks(previous, target.blocks, options.blockIds!, now)
      : null
    const restored = (partial ? partial.blocks : target.blocks).map((b) => ({ ...b, pageId: id }))
    tx.insert(workspacePageBodies)
      .values({ pageId: id, blocks: restored, updatedAt: now })
      .onConflictDoUpdate({
        target: workspacePageBodies.pageId,
        set: { blocks: restored, updatedAt: now },
      })
      .run()
    invalidatePageBlocks(handle, id)
    // A restore replaces the body, so the block a comment was anchored to can be gone. Keep the
    // thread and mark it as orphaned rather than leave it pointing at a block id that no longer
    // exists; a reanchor clears the mark when the thread finds a new home.
    orphanCommentThreadsForMissingBlocks(
      { pageId: id, liveBlockIds: restored.map((b) => b.id) },
      { db: handle, now },
    )
    rebuildWorkspacePageLinks(handle, workspaceId)
    reindexPageTags(handle, workspaceId, id)
    const newVersion = recordPageRestore(handle, {
      pageId: id,
      fromVersion: target.version,
      blocks: restored,
      props: snapshotProps(change.changed[0]),
      now,
      scope: partial ? { blockIds: partial.selected } : undefined,
    })
    const diff = diffVersions(previous, restored)
    if (partial)
      return {
        version: newVersion,
        restoredVersion: target.version,
        notice: target.notice ?? null,
        restoredFromTrash,
        missingParentId,
        scope: 'blocks' as const,
        blocksAdded: partial.added.length,
        blocksReplaced: partial.replaced.length,
        blocksRemoved: partial.removed.length,
      }
    return {
      pinnedRestoredVersion: pinned,
      version: newVersion,
      restoredVersion: target.version,
      notice: target.notice ?? null,
      restoredFromTrash,
      missingParentId,
      scope: 'page' as const,
      blocksAdded: diff.added.length,
      blocksReplaced: diff.changed.length,
      blocksRemoved: diff.removed.length,
      // HIS-026 rule 6: a restored body can point at attachments deleted since that version was
      // saved. The embeds stay in the body (the page view renders its missing state for each), and
      // the result names them so the restore dialog can list what did not come back.
      missingAttachments: missingAttachmentsIn(handle, workspaceId, restored),
    }
  }, db)
}

/** Attachments a restored body points at that the workspace no longer has. */
function missingAttachmentsIn(
  handle: LearningHubDB,
  workspaceId: string,
  blocks: readonly StoredBlock[],
): { id: string; name: string }[] {
  // An attachment is an image block whose src is `lh-file:<id>` (see core/vault/embeds), so the
  // ids come straight from the stored blocks; the body itself is never rewritten.
  const wanted: { id: string; name: string }[] = []
  const seen = new Set<string>()
  for (const block of blocks) {
    const props = (block.props ?? {}) as { src?: unknown; alt?: unknown }
    const src = typeof props.src === 'string' ? props.src : ''
    if (!src.startsWith('lh-file:')) continue
    const id = src.slice('lh-file:'.length)
    if (!id || seen.has(id)) continue
    seen.add(id)
    wanted.push({ id, name: typeof props.alt === 'string' ? props.alt : '' })
  }
  if (wanted.length === 0) return []
  const present = new Set(
    handle
      .select({ id: workspaceFiles.id })
      .from(workspaceFiles)
      .where(eq(workspaceFiles.workspaceId, workspaceId))
      .all()
      .map((f) => f.id),
  )
  return wanted.filter((w) => !present.has(w.id))
}
export function changeStoredPageTree(
  id: string,
  workspaceId: string,
  action:
    | { kind: 'move'; parentId: string | null; index?: number }
    | { kind: 'trash' }
    | { kind: 'restore' },
  db: LearningHubDB = getDb(),
) {
  const result = withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB,
      pages = pageMap(handle, workspaceId)
    const change =
      action.kind === 'move'
        ? movePage(pages, id, workspaceId, action.parentId, action.index)
        : action.kind === 'trash'
          ? trashPage(pages, id, workspaceId)
          : restorePage(pages, id, workspaceId)
    save(handle, change)
    // The search index carries a trash flag, and a page that moves in or out of the trash has to move
    // with it in the same transaction, or a trashed page keeps matching a search that excludes the
    // trash (22.9 REL-1001). Read from the saved row, so a subtree trashed in one operation moves
    // together and a restore clears the flag the same way.
    for (const page of change.changed)
      handle
        .update(pageSearchIndex)
        .set({ trashed: page.deletedAt !== null })
        .where(eq(pageSearchIndex.pageId, page.id))
        .run()
    rebuildWorkspacePageLinks(handle, workspaceId)
    return {
      page: change.pages.get(id)!,
      missingParentId: 'missingParentId' in change ? change.missingParentId : null,
    }
  }, db)
  // PGS-004 rule 5 names `page.restored` and no restore path emitted it (#3844). This function is
  // the one restore path - the trash route, the content-restore plan, a daily note and a note-system
  // restore all arrive here - so the event is emitted once, here, after the commit, rather than in
  // each caller that would have to remember.
  if (action.kind === 'restore')
    appendEvent(
      {
        workspaceId,
        type: 'page.restored',
        data: { pageId: result.page.id, title: result.page.title, kind: result.page.kind },
      },
      db,
    )
  return result
}

/** Archive changes only the metadata listing state. Bodies, aliases, shares and descendants stay. */
export function archiveStoredPage(
  id: string,
  workspaceId: string,
  archived: boolean,
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const imported = handle
      .select()
      .from(workspacePageAliases)
      .where(eq(workspacePageAliases.pageId, id))
      .all()
      .some((alias) => alias.legacyNoteId !== null)
    if (imported) throw new PageError('read_only_snapshot', 'Imported note snapshots are read-only')
    const page = setPageArchived(pageMap(handle, workspaceId), id, workspaceId, archived)
    save(handle, { pages: new Map([[page.id, page]]), changed: [page] })
    return page
  }, db)
}

export interface BulkTreeOutcome {
  /** The pages the action actually changed, in the order they were asked for. */
  done: string[]
  /** The pages it refused, with the page error's code, so the bar can say why. */
  skipped: { id: string; reason: string }[]
  /** Set when a move named a parent that no longer exists; those pages went to the workspace root. */
  missingParentId: string | null
}

/**
 * One bulk tree action over many pages in ONE transaction (spec 04.31 PGS-421 to PGS-423).
 *
 * The caller has already planned the action with `planBulkMove` / `planBulkState`, so this is the
 * write half: every page that can move does, every page the store refuses is reported instead of
 * failing the batch, and the search index and the link graph are rebuilt once at the end rather than
 * once per page. A refusal is a skip, not a rollback: the person is told which pages were left alone.
 */
export function bulkChangeStoredPageTree(
  workspaceId: string,
  ids: readonly string[],
  action:
    | { kind: 'move'; parentId: string | null; index?: number }
    | { kind: 'trash' }
    | { kind: 'restore' }
    | { kind: 'archive'; archived: boolean },
  db: LearningHubDB = getDb(),
): BulkTreeOutcome {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const pages = pageMap(handle, workspaceId)
    const done: string[] = []
    const skipped: { id: string; reason: string }[] = []
    const changed = new Map<string, Page>()
    let missingParentId: string | null = null
    for (const id of ids) {
      try {
        if (action.kind === 'archive') {
          const archived = setPageArchived(pages, id, workspaceId, action.archived)
          save(handle, { pages: new Map([[archived.id, archived]]), changed: [archived] })
          pages.set(archived.id, archived)
          changed.set(archived.id, archived)
          done.push(id)
          continue
        }
        const change =
          action.kind === 'move'
            ? movePage(pages, id, workspaceId, action.parentId, action.index)
            : action.kind === 'trash'
              ? trashPage(pages, id, workspaceId)
              : restorePage(pages, id, workspaceId)
        save(handle, change)
        for (const page of change.changed) {
          pages.set(page.id, page)
          changed.set(page.id, page)
        }
        const reportedParentId = (change as { missingParentId?: string | null }).missingParentId
        if (typeof reportedParentId === 'string' && reportedParentId) {
          missingParentId = reportedParentId
        }
        done.push(id)
      } catch (error) {
        if (error instanceof PageError) {
          skipped.push({ id, reason: error.code })
          continue
        }
        throw error
      }
    }
    // The search index carries the trash flag, so it moves with the pages in the same transaction.
    for (const page of changed.values())
      handle
        .update(pageSearchIndex)
        .set({ trashed: page.deletedAt !== null })
        .where(eq(pageSearchIndex.pageId, page.id))
        .run()
    rebuildWorkspacePageLinks(handle, workspaceId)
    return { done, skipped, missingParentId }
  }, db)
}

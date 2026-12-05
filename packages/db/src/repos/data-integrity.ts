/**
 * What can go silently wrong in a learner's own data: the reads, and the repairs that are ours
 * (spec 22.9 REL-1001).
 *
 * Six checks read tables whose leftover rows nothing cleans, plus one that is reported and repaired
 * elsewhere. Every read is bounded, every count comes from SQL rather than from the rows that
 * happened to fit, and every repair acts only on ids this scan produced and re-reads afterwards.
 *
 * Ownership, stated here so a later reader does not add a second path:
 *
 * - Attachment bytes: ours. `deleteWorkspaceFile` is a soft delete and nothing deletes a blob, so the
 *   bytes of every deleted attachment stay on the learner's disk. The repair deletes them.
 * - Search rows whose trash flag disagrees with the page: ours. The page trash path never calls
 *   `setPageScope`, so a trashed page keeps `trashed = 0` and still matches a search that excludes
 *   the trash. The repair writes the flag the page implies.
 * - Vectors for rows that are gone: ours. `embeddings` has no foreign key and is documented as a
 *   cache, so a deleted note or card leaves its vector behind forever. The repair deletes it.
 * - Bullets under a note that is gone, and wiki links to or from a note that is gone: ours, and
 *   guards rather than findings: `deleteNote` clears both, and nothing in the schema enforces it.
 * - Broken attachment embeds: reported only. The block is the learner's own writing.
 * - Broken relation cells: reported only, for now. The repair is `repairStoredRelation({ rowId,
 *   propertyId, danglingId, replacement })` from the database relation lane, which writes through
 *   `updateStoredDatabaseCell` so the cell gets the same validation, page-side title effects and
 *   history record the grid gets. It is not on main yet, so this module reports the ids a caller
 *   would hand it and writes no relation cell itself.
 */
import { and, count, eq, inArray, isNotNull, isNull, notInArray, or, sql } from 'drizzle-orm'
import {
  DATA_INTEGRITY_LIMIT,
  integrityCheckDefinition,
  planIntegrityRepair,
  type IntegrityCheckFinding,
  type IntegrityCheckId,
  type DataIntegrityReport,
} from '@learning-hub/core/integrity'
import { getDb, type LearningHubDB } from '../client'
import {
  databaseProperties,
  databaseRows,
  databaseValues,
  embeddings,
  noteBullets,
  noteLinks,
  notes,
  pageSearchIndex,
  workspacePages,
} from '../schema'
import { withTransaction } from '../transaction'
import { findOrphanBlobs, reclaimOrphanBlobs } from './orphan-blobs'

/** How many rows one table read may return before a count is the only thing left that is exact. */
const READ_LIMIT = 20_000

/**
 * Embedding kind to its source table. Mirrors `tableFor` in `power-tools.ts`, written out because
 * that function derives `${kind}s` and would ask for `canvass`. A test keeps the two lists equal.
 */
export const EMBEDDING_TABLES = {
  note: 'notes',
  card: 'cards',
  lesson: 'lessons',
  highlight: 'highlights',
  journal: 'journal_entries',
  source: 'sources',
  idea: 'ideas',
  mindmap: 'mindmaps',
  canvas: 'canvases',
  palace: 'palaces',
  goal: 'goals',
  capture: 'quick_captures',
} as const

const finding = (
  id: IntegrityCheckId,
  count: number,
  ids: readonly string[],
  reasons: IntegrityCheckFinding['reasons'] = [],
  bytes?: number,
): IntegrityCheckFinding => ({
  id,
  count,
  ids: ids.slice(0, DATA_INTEGRITY_LIMIT),
  reasons,
  ...(bytes === undefined ? {} : { bytes }),
})

/** Attachment bytes no live file row names, and the embeds that name a file that is gone. */
function readFileBytes(database: LearningHubDB): {
  orphans: IntegrityCheckFinding
  broken: IntegrityCheckFinding
} {
  const found = findOrphanBlobs(database)
  const byReason = new Map<string, number>()
  for (const ref of found.brokenRefs) byReason.set(ref.reason, (byReason.get(ref.reason) ?? 0) + 1)
  const brokenIds = [...new Set(found.brokenRefs.map((ref) => ref.fileId))]
  return {
    orphans: finding(
      'orphan-bytes',
      found.totalBlobs,
      found.orphans.map((blob) => blob.hash),
      [{ reason: 'no-live-file-row', count: found.totalBlobs }],
      found.totalBytes,
    ),
    broken: finding(
      'broken-embed',
      found.brokenRefs.length,
      brokenIds,
      [...byReason.entries()].map(([reason, count]) => ({ reason, count })),
    ),
  }
}

/**
 * Search rows whose trash flag disagrees with the page they index, plus rows for a page that is not
 * there at all. The unit is a page, because the repair writes a page's rows together.
 */
function readStaleSearchRows(database: LearningHubDB): IntegrityCheckFinding {
  const flagWrong = or(
    and(isNull(workspacePages.deletedAt), eq(pageSearchIndex.trashed, true)),
    and(isNotNull(workspacePages.deletedAt), eq(pageSearchIndex.trashed, false)),
  )!
  const withoutPage = isNull(workspacePages.id)
  const join = eq(pageSearchIndex.pageId, workspacePages.id)
  const total = (where: ReturnType<typeof or>) =>
    database
      .select({ n: sql<number>`count(distinct ${pageSearchIndex.pageId})` })
      .from(pageSearchIndex)
      .leftJoin(workspacePages, join)
      .where(where)
      .get()?.n ?? 0
  const hidden = total(withoutPage)
  const flagged = total(flagWrong)
  const ids = database
    .selectDistinct({ pageId: pageSearchIndex.pageId })
    .from(pageSearchIndex)
    .leftJoin(workspacePages, join)
    .where(or(withoutPage, flagWrong))
    .limit(DATA_INTEGRITY_LIMIT)
    .all()
    .map((row) => row.pageId)
  return finding('stale-search-rows', hidden + flagged, ids, [
    { reason: 'no-page', count: hidden },
    { reason: 'trash-flag', count: flagged },
  ])
}

/** Vectors whose row is gone. `embeddings` is a cache, so the repair deletes them. */
function readOrphanEmbeddings(database: LearningHubDB): IntegrityCheckFinding {
  const ids: string[] = []
  let total = 0
  for (const [kind, table] of Object.entries(EMBEDDING_TABLES)) {
    const where = sql.raw(`kind = '${kind}' AND ref_id NOT IN (SELECT id FROM "${table}")`)
    total +=
      database.all<{ c: number }>(sql`SELECT count(*) AS c FROM embeddings WHERE ${where}`)[0]?.c ??
      0
    if (ids.length < DATA_INTEGRITY_LIMIT) {
      const rows = database.all<{ id: number }>(
        sql`SELECT id FROM embeddings WHERE ${where} ORDER BY id LIMIT ${DATA_INTEGRITY_LIMIT - ids.length}`,
      )
      for (const row of rows) ids.push(String(row.id))
    }
  }
  return finding('orphan-embeddings', total, ids, [{ reason: 'row-gone', count: total }])
}

/** Bullets under a note that is not there. The column has no foreign key. */
function readOrphanBullets(database: LearningHubDB): IntegrityCheckFinding {
  const where = notInArray(noteBullets.noteId, database.select({ id: notes.id }).from(notes))
  const total = database.select({ n: count() }).from(noteBullets).where(where).get()?.n ?? 0
  const ids = database
    .select({ id: noteBullets.id })
    .from(noteBullets)
    .where(where)
    .limit(DATA_INTEGRITY_LIMIT)
    .all()
    .map((row) => String(row.id))
  return finding('orphan-bullets', total, ids, [{ reason: 'note-gone', count: total }])
}

/** Wiki links whose source or target note is not there. Neither column has a foreign key. */
function readDanglingNoteLinks(database: LearningHubDB): IntegrityCheckFinding {
  const noteIds = database.select({ id: notes.id }).from(notes)
  const where = or(
    notInArray(noteLinks.fromNoteId, noteIds),
    notInArray(noteLinks.toNoteId, noteIds),
  )!
  const total = database.select({ n: count() }).from(noteLinks).where(where).get()?.n ?? 0
  const ids = database
    .select({ id: noteLinks.id })
    .from(noteLinks)
    .where(where)
    .limit(DATA_INTEGRITY_LIMIT)
    .all()
    .map((row) => String(row.id))
  return finding('dangling-note-links', total, ids, [{ reason: 'note-gone', count: total }])
}

/**
 * Relation cells pointing at a row that is not there. Reported only: the repair is
 * `repairStoredRelation` in the database relation lane, and this module must not grow a second path
 * for writing a relation cell. Each id is `rowId:propertyId:danglingId`, which is exactly what that
 * call takes.
 */
function readBrokenRelationCells(database: LearningHubDB): IntegrityCheckFinding {
  const relationProperties = new Set(
    database
      .select({ id: databaseProperties.id })
      .from(databaseProperties)
      .where(eq(databaseProperties.type, 'relation'))
      .limit(READ_LIMIT)
      .all()
      .map((row) => row.id),
  )
  const rowIds = new Set(
    database
      .select({ id: databaseRows.id })
      .from(databaseRows)
      .limit(READ_LIMIT)
      .all()
      .map((row) => row.id),
  )
  const cells = database
    .select({
      rowId: databaseValues.rowId,
      propertyId: databaseValues.propertyId,
      value: databaseValues.value,
    })
    .from(databaseValues)
    .limit(READ_LIMIT)
    .all()
    .filter((cell) => relationProperties.has(cell.propertyId))
  let total = 0
  const ids: string[] = []
  for (const cell of cells) {
    const targets = Array.isArray(cell.value)
      ? cell.value.filter((value): value is string => typeof value === 'string')
      : []
    const broken = targets.filter((target) => !rowIds.has(target))
    if (broken.length === 0) continue
    total += broken.length
    for (const target of broken) {
      if (ids.length >= DATA_INTEGRITY_LIMIT) break
      ids.push(`${cell.rowId}:${cell.propertyId}:${target}`)
    }
  }
  return finding('broken-relation-cell', total, ids, [{ reason: 'target-gone', count: total }])
}

/** Every check, in the order the screen shows them. */
export function findDataIntegrityProblems(database: LearningHubDB = getDb()): DataIntegrityReport {
  const files = readFileBytes(database)
  return {
    checks: [
      files.orphans,
      files.broken,
      readStaleSearchRows(database),
      readOrphanEmbeddings(database),
      readOrphanBullets(database),
      readDanglingNoteLinks(database),
      readBrokenRelationCells(database),
    ],
    // Only the attachment check depends on a read that could hide something still in use, so only it
    // is refused when that read was truncated. The others act on ids they saw, and a short sample
    // only means the count is short.
    scanIncomplete: findOrphanBlobs(database).scanIncomplete,
  }
}

export interface IntegrityRepairOutcome {
  readonly check: IntegrityCheckId
  /** Rows the database actually changed or removed, not the rows the plan named. */
  readonly cleared: number
  readonly bytes: number
  readonly deferred: number
  readonly refused: 'scan-incomplete' | 'report-only' | null
}

export interface IntegrityRepairResult {
  readonly before: DataIntegrityReport
  readonly after: DataIntegrityReport
  readonly outcomes: readonly IntegrityRepairOutcome[]
  readonly cleared: number
  readonly bytes: number
}

function repairOne(
  database: LearningHubDB,
  check: IntegrityCheckId,
  report: DataIntegrityReport,
  limit: number,
): IntegrityRepairOutcome {
  const plan = planIntegrityRepair(report, check, limit)
  if (plan.refused !== null) {
    return { check, cleared: 0, bytes: 0, deferred: plan.deferred, refused: plan.refused }
  }
  if (check === 'orphan-bytes') {
    // The blob repair owns its own transaction, its own cap and its own refusal: it re-reads before
    // and after and reports the bytes the database actually gave back.
    const result = reclaimOrphanBlobs(database, limit)
    return {
      check,
      cleared: result.deletedBlobs,
      bytes: result.bytes,
      deferred: result.plan.deferred,
      refused: result.plan.refused,
    }
  }
  if (plan.ids.length === 0) {
    return { check, cleared: 0, bytes: 0, deferred: plan.deferred, refused: null }
  }
  let cleared = 0
  if (check === 'stale-search-rows') {
    const pages = database
      .select({ id: workspacePages.id, deletedAt: workspacePages.deletedAt })
      .from(workspacePages)
      .where(inArray(workspacePages.id, [...plan.ids]))
      .all()
    const trashedByPage = new Map(pages.map((page) => [page.id, page.deletedAt !== null]))
    withTransaction((tx) => {
      for (const pageId of plan.ids) {
        const trashed = trashedByPage.get(pageId)
        cleared +=
          trashed === undefined
            ? tx.delete(pageSearchIndex).where(eq(pageSearchIndex.pageId, pageId)).run().changes
            : tx
                .update(pageSearchIndex)
                .set({ trashed })
                .where(eq(pageSearchIndex.pageId, pageId))
                .run().changes
      }
    }, database)
  } else if (check === 'orphan-embeddings') {
    withTransaction((tx) => {
      cleared = tx
        .delete(embeddings)
        .where(
          inArray(
            embeddings.id,
            plan.ids.map((id) => Number(id)),
          ),
        )
        .run().changes
    }, database)
  } else if (check === 'orphan-bullets') {
    withTransaction((tx) => {
      cleared = tx
        .delete(noteBullets)
        .where(
          inArray(
            noteBullets.id,
            plan.ids.map((id) => Number(id)),
          ),
        )
        .run().changes
    }, database)
  } else if (check === 'dangling-note-links') {
    withTransaction((tx) => {
      cleared = tx
        .delete(noteLinks)
        .where(
          inArray(
            noteLinks.id,
            plan.ids.map((id) => Number(id)),
          ),
        )
        .run().changes
    }, database)
  }
  return { check, cleared, bytes: 0, deferred: plan.deferred, refused: null }
}

/**
 * Repair one check or every repairable one, each bounded, then re-read the whole scan so the caller
 * reports what it measured. A report-only check is named in the outcomes with `refused`, so a caller
 * cannot mistake silence for success.
 */
export function repairDataIntegrity(
  database: LearningHubDB = getDb(),
  options: { check?: IntegrityCheckId | 'all'; limit?: number } = {},
): IntegrityRepairResult {
  const limit = Math.max(0, Math.floor(options.limit ?? DATA_INTEGRITY_LIMIT))
  const before = findDataIntegrityProblems(database)
  const selected =
    options.check === undefined || options.check === 'all'
      ? before.checks.map((check) => check.id)
      : [options.check]
  const outcomes: IntegrityRepairOutcome[] = []
  for (const check of selected) {
    if (!before.checks.some((found) => found.id === check)) continue
    outcomes.push(repairOne(database, check, before, limit))
  }
  const after = findDataIntegrityProblems(database)
  return {
    before,
    after,
    outcomes,
    cleared: outcomes.reduce((sum, outcome) => sum + outcome.cleared, 0),
    bytes: outcomes.reduce((sum, outcome) => sum + outcome.bytes, 0),
  }
}

/** The repair a check is allowed to run, for a caller that has to explain itself before running it. */
export function describeCheckRepair(check: IntegrityCheckId): string {
  const definition = integrityCheckDefinition(check)
  return definition.mode === 'report'
    ? `${check}: reported only`
    : `${check}: repairs ${definition.repairs ?? 'nothing'}`
}

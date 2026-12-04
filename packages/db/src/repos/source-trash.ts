/**
 * Reading source trash (migration 683, section 5 slice S5-RV5j).
 *
 * `trashSource` snapshots a source with everything that hangs off it, deletes it, and leaves the
 * same permanent sync tombstone the hard delete left. `restoreSource` removes that tombstone first
 * (as `restoreHighlight` does) and puts every row back under its old id. `purgeSource` and
 * `purgeSourceTrash` end the window for good; a highlight whose source was purged is refused by
 * `restoreHighlight` with 'source-gone'.
 *
 * The snapshot also keeps the reading position and the annotation log. A snapshot written before
 * they were added has no such keys and restores as it always did (`?? []`).
 *
 * The snapshot holds raw rows (column names as stored), so a restore does not depend on the drizzle
 * column set of the day: columns that no longer exist are dropped, new ones take their default.
 */
import { desc, eq, lte, sql } from 'drizzle-orm'
import { sourceTrash, type SourceTrashRow } from '../schema'
import { computeRecordNaturalKey } from '../sync'
import { recordDeletionTombstone } from './sync-meta'
import { withTransaction } from '../transaction'
import { getDb, type LearningHubDB } from '../index'

const DAY_MS = 86_400_000
export const SOURCE_TRASH_DAYS = 30

/** Child tables, in the order they are put back (parents before children). */
const CHILD_TABLES = [
  'reading_books',
  'reading_book_chapters',
  'reading_book_pages',
  'highlights',
  'sq3r_sessions',
  // The stored reading position (drizzle `readingOffsets`, table `reading_positions`, one row per
  // source) and the annotation change log. Both hang off `source_id`; a restore without them lost
  // where the reader was and the history of every highlight edit. No migration: the tables exist.
  'reading_positions',
  'annotation_log',
] as const

type RawRow = Record<string, unknown>
export interface SourceSnapshot {
  version: 1
  source: RawRow
  children: Record<string, RawRow[]>
  /** Highlight id to card id, for every highlight that fed a card, so a restore can re-link them. */
  cardLinks: { highlightId: number; cardId: number }[]
}

export type SourceRestoreRefusal = 'not-found' | 'expired' | 'duplicate' | 'corrupt'

const q = (name: string) => `"${name.replace(/"/g, '""')}"`

function tableExists(raw: LearningHubDB['$client'], name: string): boolean {
  return !!raw.prepare(`SELECT 1 FROM sqlite_master WHERE type='table' AND name=?`).get(name)
}

function columnsOf(raw: LearningHubDB['$client'], name: string): Set<string> {
  return new Set(
    (raw.prepare(`PRAGMA table_info(${q(name)})`).all() as { name: string }[]).map((c) => c.name),
  )
}

function insertRow(raw: LearningHubDB['$client'], table: string, row: RawRow): void {
  const cols = columnsOf(raw, table)
  const keys = Object.keys(row).filter((k) => cols.has(k))
  if (keys.length === 0) return
  raw
    .prepare(
      `INSERT OR REPLACE INTO ${q(table)} (${keys.map(q).join(',')}) VALUES (${keys.map(() => '?').join(',')})`,
    )
    .run(...keys.map((k) => row[k] as never))
}

function sourceTombstoneKey(source: RawRow): string | null {
  return computeRecordNaturalKey('sources', source)
}

/** Trash a source. Returns the trash row, or null for an unknown source. */
export function trashSource(
  id: number,
  opts: { now?: Date; db?: LearningHubDB } = {},
): SourceTrashRow | null {
  const db = opts.db ?? getDb()
  const raw = db.$client
  const now = opts.now ?? new Date()
  const source = raw.prepare(`SELECT * FROM "sources" WHERE id = ?`).get(id) as RawRow | undefined
  if (!source) return null
  const children: Record<string, RawRow[]> = {}
  for (const table of CHILD_TABLES) {
    children[table] = tableExists(raw, table)
      ? (raw.prepare(`SELECT * FROM ${q(table)} WHERE source_id = ?`).all(id) as RawRow[])
      : []
  }
  const cardLinks = (children['highlights'] ?? [])
    .filter((h) => h['card_id'] !== null && h['card_id'] !== undefined)
    .map((h) => ({ highlightId: Number(h['id']), cardId: Number(h['card_id']) }))
  const snapshot: SourceSnapshot = { version: 1, source, children, cardLinks }
  const key = sourceTombstoneKey(source)
  const trash = withTransaction((tx) => {
    const [t] = tx
      .insert(sourceTrash)
      .values({
        sourceId: id,
        title: String(source['title'] ?? ''),
        kind: String(source['kind'] ?? ''),
        snapshotJson: JSON.stringify(snapshot),
        highlightCount: (children['highlights'] ?? []).length,
        deletedAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + SOURCE_TRASH_DAYS * DAY_MS).toISOString(),
      })
      .returning()
      .all()
    for (const table of [...CHILD_TABLES].reverse()) {
      if (tableExists(raw, table))
        raw.prepare(`DELETE FROM ${q(table)} WHERE source_id = ?`).run(id)
    }
    raw.prepare(`DELETE FROM "sources" WHERE id = ?`).run(id)
    return t ?? null
  }, db)
  if (trash && key) {
    try {
      recordDeletionTombstone('sources', key, raw)
    } catch {
      // best effort, as for every tombstone: it must never fail the user's delete
    }
  }
  return trash
}

/** The trash, newest first, without the snapshot body. Expired rows are not listed. */
export function listSourceTrash(
  opts: { now?: Date; db?: LearningHubDB } = {},
): Omit<SourceTrashRow, 'snapshotJson'>[] {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  return db
    .select({
      id: sourceTrash.id,
      sourceId: sourceTrash.sourceId,
      title: sourceTrash.title,
      kind: sourceTrash.kind,
      highlightCount: sourceTrash.highlightCount,
      deletedAt: sourceTrash.deletedAt,
      expiresAt: sourceTrash.expiresAt,
    })
    .from(sourceTrash)
    .where(sql`${sourceTrash.expiresAt} > ${now}`)
    .orderBy(desc(sourceTrash.id))
    .all()
}

/** True when the source's own row is in the trash and the window is still open. */
export function isSourceInTrash(
  sourceId: number,
  opts: { now?: Date; db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  return (
    db
      .select({ id: sourceTrash.id })
      .from(sourceTrash)
      .where(sql`${sourceTrash.sourceId} = ${sourceId} AND ${sourceTrash.expiresAt} > ${now}`)
      .all().length > 0
  )
}

/**
 * Put a trashed source back with its old id and everything it held. The sync tombstone goes first:
 * a merge that still saw it would delete the row again. Refused with a named reason when the entry
 * is gone or expired, or a source already holds the id or the same title and creation time.
 */
export function restoreSource(
  trashId: number,
  opts: { now?: Date; db?: LearningHubDB } = {},
):
  | { ok: true; sourceId: number; restoredHighlights: number; relinkedCards: number }
  | { ok: false; reason: SourceRestoreRefusal } {
  const db = opts.db ?? getDb()
  const raw = db.$client
  const now = opts.now ?? new Date()
  const [entry] = db.select().from(sourceTrash).where(eq(sourceTrash.id, trashId)).all()
  if (!entry) return { ok: false, reason: 'not-found' }
  if (!(now.getTime() < Date.parse(entry.expiresAt))) return { ok: false, reason: 'expired' }
  let snap: SourceSnapshot
  try {
    snap = JSON.parse(entry.snapshotJson) as SourceSnapshot
    if (!snap || typeof snap.source !== 'object') throw new Error('bad')
  } catch {
    return { ok: false, reason: 'corrupt' }
  }
  const idTaken = raw.prepare(`SELECT 1 FROM "sources" WHERE id = ?`).get(entry.sourceId)
  const key = sourceTombstoneKey(snap.source)
  const sameNatural =
    key !== null &&
    (raw.prepare(`SELECT * FROM "sources"`).all() as RawRow[]).some(
      (r) => sourceTombstoneKey(r) === key,
    )
  if (idTaken || sameNatural) return { ok: false, reason: 'duplicate' }
  let relinked = 0
  withTransaction(() => {
    if (key && tableExists(raw, 'sync_tombstones')) {
      raw
        .prepare(`DELETE FROM "sync_tombstones" WHERE table_name = ? AND record_key = ?`)
        .run('sources', key)
    }
    insertRow(raw, 'sources', snap.source)
    for (const table of CHILD_TABLES) {
      if (!tableExists(raw, table)) continue
      for (const row of snap.children[table] ?? []) {
        if (table === 'highlights') {
          const cardId = row['card_id']
          if (cardId !== null && cardId !== undefined) {
            const exists = tableExists(raw, 'cards')
              ? raw.prepare(`SELECT 1 FROM "cards" WHERE id = ?`).get(cardId as never)
              : undefined
            if (exists) relinked++
            else row['card_id'] = null
          }
        }
        insertRow(raw, table, row)
      }
    }
    raw.prepare(`DELETE FROM "source_trash" WHERE id = ?`).run(trashId)
  }, db)
  return {
    ok: true,
    sourceId: entry.sourceId,
    restoredHighlights: (snap.children['highlights'] ?? []).length,
    relinkedCards: relinked,
  }
}

/** End one entry's window now. A highlight restore for that source is then refused as 'source-gone'. */
export function purgeSource(trashId: number, opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  const [entry] = db.select().from(sourceTrash).where(eq(sourceTrash.id, trashId)).all()
  if (!entry) return false
  return withTransaction((tx) => {
    tx.delete(sourceTrash).where(eq(sourceTrash.id, trashId)).run()
    return true
  }, db)
}

/** Remove expired source trash rows. Tombstones are never touched. Returns how many rows went. */
export function purgeSourceTrash(opts: { now?: Date; db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  return db.delete(sourceTrash).where(lte(sourceTrash.expiresAt, now)).run().changes ?? 0
}

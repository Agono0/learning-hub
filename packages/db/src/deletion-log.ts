/**
 * The deletion log (migration 218; spec 12-history-sync HIS-073).
 *
 * Keeps what was deleted in the last 30 days so a user can find something they did not notice
 * disappearing. A row is type, title, time and the trash entry when one exists: never content
 * (rule 6). A permanent delete (no trash entry) is logged with permanent = true and gets no
 * restore action (rule 5). The window matches trash retention so a log row always points at
 * something still restorable (rule 2); rotation runs on every write and read, so a purge pass
 * and a log row never drift apart (rule 3).
 *
 * Recording is best-effort: a failed log write never fails the delete itself.
 */
import { randomUUID } from 'node:crypto'
import { getRawDb, type RawSqliteHandle } from './client'

/** The retention window in days (HIS-073 rule 2, matches trash retention). */
export const DELETION_LOG_WINDOW_DAYS = 30

/** Longest stored title. */
export const DELETION_TITLE_MAX = 200

export interface DeletionEntry {
  id: string
  itemType: string
  itemId: string
  title: string
  deletedAt: number
  trashEntryId: string | null
  permanent: boolean
}

export interface LogDeletionInput {
  itemType: string
  itemId: string
  title: string
  /** The restorable trash entry when the delete was a trash move; omit for permanent deletes. */
  trashEntryId?: string
  permanent?: boolean
  /** Defaults to now; tests pass a fixed clock. */
  at?: number
}

function handle(raw?: RawSqliteHandle): RawSqliteHandle {
  return raw ?? getRawDb()
}

/** Drops rows older than the retention window (HIS-073 rules 2 and 3). */
export function rotateDeletionLog(opts: { now?: number; raw?: RawSqliteHandle } = {}): number {
  const now = opts.now ?? Date.now()
  const cutoff = now - DELETION_LOG_WINDOW_DAYS * 24 * 60 * 60 * 1000
  const res = handle(opts.raw).prepare('DELETE FROM deletion_log WHERE deleted_at < ?').run(cutoff)
  return (res as { changes?: number }).changes ?? 0
}

/**
 * Records one deletion. Titles are truncated, never content. Best-effort: callers should not
 * let a logging failure surface, so this never throws for a missing table on an unmigrated DB.
 */
export function logDeletion(input: LogDeletionInput, opts: { raw?: RawSqliteHandle } = {}): void {
  const at = input.at ?? Date.now()
  try {
    handle(opts.raw)
      .prepare(
        `INSERT INTO deletion_log (id, item_type, item_id, title, deleted_at, trash_entry_id, permanent)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        randomUUID(),
        input.itemType,
        input.itemId,
        input.title.slice(0, DELETION_TITLE_MAX),
        at,
        input.trashEntryId ?? null,
        input.permanent === true ? 1 : 0,
      )
    rotateDeletionLog({ now: at, raw: opts.raw })
  } catch {
    // The delete itself already happened; the log must never fail it.
  }
}

/** Rows inside the retention window, newest first, optionally filtered by title (rule 4). */
export function listDeletions(
  opts: { q?: string; limit?: number; now?: number; raw?: RawSqliteHandle } = {},
): DeletionEntry[] {
  const now = opts.now ?? Date.now()
  rotateDeletionLog({ now, raw: opts.raw })
  const cutoff = now - DELETION_LOG_WINDOW_DAYS * 24 * 60 * 60 * 1000
  const limit = Math.min(Math.max(opts.limit ?? 500, 1), 5000)
  const q = opts.q?.trim()
  const rows = (
    q
      ? handle(opts.raw)
          .prepare(
            `SELECT * FROM deletion_log WHERE deleted_at >= ? AND title LIKE ? ESCAPE '\\'
             ORDER BY deleted_at DESC LIMIT ?`,
          )
          .all(cutoff, `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`, limit)
      : handle(opts.raw)
          .prepare(
            'SELECT * FROM deletion_log WHERE deleted_at >= ? ORDER BY deleted_at DESC LIMIT ?',
          )
          .all(cutoff, limit)
  ) as Record<string, unknown>[]
  return rows.map((r) => ({
    id: String(r.id),
    itemType: String(r.item_type),
    itemId: String(r.item_id),
    title: String(r.title),
    deletedAt: Number(r.deleted_at),
    trashEntryId:
      r.trash_entry_id === null || r.trash_entry_id === undefined ? null : String(r.trash_entry_id),
    permanent: r.permanent === 1 || r.permanent === true,
  }))
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`
}

/**
 * The log as CSV (HIS-073 rule 4): titles and times only, UTF-8 with a byte order mark so
 * Arabic titles open correctly in spreadsheet apps.
 */
export function deletionsToCsv(rows: DeletionEntry[]): string {
  const lines = [
    'type,title,deleted_at,restorable',
    ...rows.map((r) =>
      [
        csvCell(r.itemType),
        csvCell(r.title),
        csvCell(new Date(r.deletedAt).toISOString()),
        r.permanent ? 'no' : 'yes',
      ].join(','),
    ),
  ]
  // The byte order mark keeps Arabic titles readable when the file opens in a spreadsheet app.
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

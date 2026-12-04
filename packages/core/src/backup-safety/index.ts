/**
 * Restore safety net: rules for the pre-restore snapshot.
 *
 * A Full Replace restore deletes every non-device-local table before it inserts the file's rows.
 * If the learner picked the wrong file, or an old one, the current data is gone. The server
 * therefore writes a snapshot of the current data first, keeps the newest few, and lets the
 * learner put one back. This module holds the pure rules (names, retention, listing, wording);
 * the file and database work lives in the web handler.
 *
 * Snapshot ids are file names, so they are validated against one strict pattern before any
 * path is built from them. A client can never name a path.
 */

/** How many snapshots are kept. A new one pushes out the oldest. */
export const SAFETY_KEEP = 3
/** Refuse to snapshot into a directory already holding this many bytes of snapshots. */
export const SAFETY_MAX_TOTAL_BYTES = 512 * 1024 * 1024

export type SafetyReason = 'replace' | 'undo'

const ID_PATTERN = /^pre-(replace|undo)-(\d{8}T\d{9}Z)\.json$/

export interface SafetySnapshot {
  id: string
  reason: SafetyReason
  /** ISO time the snapshot was taken, read back from the id. */
  takenAt: string
  bytes: number
}

/** Stamp used in ids: sortable, no colons, millisecond precision, e.g. 20261203T001200123Z. */
function stamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, '').replace('.', '')
}

export function snapshotId(reason: SafetyReason, now: Date): string {
  return `pre-${reason}-${stamp(now)}.json`
}

export function isSnapshotId(id: unknown): id is string {
  return typeof id === 'string' && parseSnapshotId(id) !== null
}

/** Parse an id back into its parts, or null when it is not one of ours. */
export function parseSnapshotId(id: string): { reason: SafetyReason; takenAt: string } | null {
  const m = ID_PATTERN.exec(id)
  if (!m) return null
  const s = m[2]!
  const iso = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}.${s.slice(15, 18)}Z`
  if (Number.isNaN(Date.parse(iso))) return null
  return { reason: m[1] as SafetyReason, takenAt: iso }
}

/** Newest first. Files that are not snapshot ids are dropped, never listed or deleted. */
export function listSnapshots(files: readonly { name: string; bytes: number }[]): SafetySnapshot[] {
  const out: SafetySnapshot[] = []
  for (const f of files) {
    const p = parseSnapshotId(f.name)
    if (p) out.push({ id: f.name, reason: p.reason, takenAt: p.takenAt, bytes: f.bytes })
  }
  // By time, not by name: the reason sits before the stamp in the name.
  return out.sort((a, b) =>
    a.takenAt !== b.takenAt
      ? a.takenAt < b.takenAt
        ? 1
        : -1
      : a.id < b.id
        ? 1
        : a.id > b.id
          ? -1
          : 0,
  )
}

/**
 * Which snapshots to delete so that at most `keep` remain, counting a snapshot about to be
 * written. Only ids of ours are ever returned.
 */
export function pruneList(
  files: readonly { name: string; bytes: number }[],
  keep: number = SAFETY_KEEP,
): string[] {
  const k = Math.max(1, Math.floor(keep))
  // The new snapshot takes one slot, so keep k - 1 existing ones.
  return listSnapshots(files)
    .slice(Math.max(0, k - 1))
    .map((s) => s.id)
}

export type SnapshotRefusal = 'too-large'

/** Whether another snapshot of `incomingBytes` fits, after the prune above has happened. */
export function canSnapshot(
  files: readonly { name: string; bytes: number }[],
  incomingBytes: number,
  keep: number = SAFETY_KEEP,
): { ok: true } | { ok: false; reason: SnapshotRefusal } {
  const doomed = new Set(pruneList(files, keep))
  const used = listSnapshots(files)
    .filter((s) => !doomed.has(s.id))
    .reduce((n, s) => n + s.bytes, 0)
  return used + incomingBytes > SAFETY_MAX_TOTAL_BYTES
    ? { ok: false, reason: 'too-large' }
    : { ok: true }
}

/** Whole minutes, hours or days since the snapshot, for the list. Never negative. */
export function ageLabelParts(
  takenAt: string,
  now: Date,
): { unit: 'minute' | 'hour' | 'day'; n: number } {
  const ms = Math.max(0, now.getTime() - Date.parse(takenAt))
  const minutes = Math.floor(ms / 60000)
  if (minutes < 60) return { unit: 'minute', n: minutes }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { unit: 'hour', n: hours }
  return { unit: 'day', n: Math.floor(hours / 24) }
}

/** The word the user must type before a snapshot is put back. */
export const UNDO_CONFIRM_WORD = 'UNDO'

export function undoConfirmed(typed: string): boolean {
  return typed.trim() === UNDO_CONFIRM_WORD
}

/**
 * One history from two devices (AMB-4003).
 *
 * A session record can reach the history twice: once from the device that ran
 * the session and once from a device that synced it, and a user can also run
 * the same session on two devices by accident. The rules below keep the
 * history a record rather than a total: a record is identified by its own id,
 * two records describing the same session are folded into one, and a fold
 * never sums two copies of the same minutes.
 *
 * Nothing here reads a clock. Every decision comes from values already on the
 * record, so merging the same pair twice gives the same answer.
 */

import type { FocusSessionRecord } from '../session-record'

/** Two records starting this close together, from different devices, are one session. */
export const SAME_SESSION_WINDOW_MS = 5 * 60 * 1000

/** A record without a device is treated as this device. */
export const UNKNOWN_DEVICE = 'unknown'

export interface MergeConflict {
  sessionId: string
  field: string
  kept: string | number | null
  dropped: string | number | null
}

export interface MergeResult {
  records: FocusSessionRecord[]
  /** Same session seen twice and folded into one. */
  folded: string[]
  /** Same id with different values; the newer correction won. */
  conflicts: MergeConflict[]
}

function deviceOf(record: FocusSessionRecord): string {
  const device = (record as { deviceId?: string }).deviceId
  return device && device.length > 0 ? device : UNKNOWN_DEVICE
}

function startMs(record: FocusSessionRecord): number {
  return Date.parse(record.startedAt)
}

/** The record that wins when the same id arrives twice: the later correction, else the later edit. */
function preferred(a: FocusSessionRecord, b: FocusSessionRecord): FocusSessionRecord {
  const aCorr = a.correctedAt ? Date.parse(a.correctedAt) : 0
  const bCorr = b.correctedAt ? Date.parse(b.correctedAt) : 0
  if (aCorr !== bCorr) return aCorr > bCorr ? a : b
  return startMs(a) >= startMs(b) ? a : b
}

const COMPARED_FIELDS = ['focusedSeconds', 'endedAt', 'rating', 'localDate', 'deviceId'] as const

function valueFor(
  record: FocusSessionRecord,
  field: (typeof COMPARED_FIELDS)[number],
): string | number | null {
  switch (field) {
    case 'focusedSeconds':
      return record.focusedSeconds
    case 'endedAt':
      return record.endedAt ?? null
    case 'rating':
      return record.rating ?? null
    case 'localDate':
      return record.localDate ?? null
    case 'deviceId':
      return deviceOf(record)
  }
}

function conflictsFor(
  sessionId: string,
  kept: FocusSessionRecord,
  dropped: FocusSessionRecord,
): MergeConflict[] {
  const out: MergeConflict[] = []
  for (const field of COMPARED_FIELDS) {
    const k = valueFor(kept, field)
    const d = valueFor(dropped, field)
    if (k !== d) out.push({ sessionId, field, kept: k, dropped: d })
  }
  return out
}

/**
 * Merges two devices' histories. A record with the same id is taken once; a
 * record from another device that starts within the window of one already
 * taken is folded into it, and the two are never added together.
 */
export function mergeSessionRecords(
  left: readonly FocusSessionRecord[],
  right: readonly FocusSessionRecord[],
): MergeResult {
  const byId = new Map<string, FocusSessionRecord>()
  const conflicts: MergeConflict[] = []

  for (const record of [...left, ...right]) {
    const existing = byId.get(record.id)
    if (!existing) {
      byId.set(record.id, record)
      continue
    }
    const winner = preferred(existing, record)
    const loser = winner === existing ? record : existing
    conflicts.push(...conflictsFor(record.id, winner, loser))
    byId.set(record.id, winner)
  }

  const ordered = [...byId.values()].sort(
    (a, b) => startMs(a) - startMs(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )
  const kept: FocusSessionRecord[] = []
  const folded: string[] = []

  for (const record of ordered) {
    const twin = kept.find(
      (k) =>
        deviceOf(k) !== deviceOf(record) &&
        Math.abs(startMs(k) - startMs(record)) <= SAME_SESSION_WINDOW_MS,
    )
    if (twin) {
      folded.push(record.id)
      continue
    }
    kept.push(record)
  }

  return { records: kept, folded, conflicts }
}

/**
 * True when the merged history holds no two records that describe one session:
 * no pair from different devices starts inside the same window. This is what a
 * caller checks before showing a total, so a double-count cannot reach the
 * screen even if the merge is called again over an already merged list.
 */
export function noDuplicateSessions(records: readonly FocusSessionRecord[]): boolean {
  for (let i = 0; i < records.length; i += 1) {
    for (let j = i + 1; j < records.length; j += 1) {
      const a = records[i]!
      const b = records[j]!
      if (
        deviceOf(a) !== deviceOf(b) &&
        Math.abs(startMs(a) - startMs(b)) <= SAME_SESSION_WINDOW_MS
      ) {
        return false
      }
    }
  }
  return true
}

/**
 * Retention for transcripts and extracted text (spec 18/09 RDX-002).
 *
 * Off by default, and it only ever removes derived data: the source file and the reader's annotations are never
 * touched by a retention run, because those are the things a person would notice missing and cannot regenerate.
 * An item with a queued mutation is skipped, since deleting the extracted text out from under a pending write is how
 * a save turns into a lost document. Turning retention off stops future runs and does not restore what a past run
 * removed, and the settings line says exactly that.
 */

export type RetentionKind = 'transcripts' | 'extractedText'
export type RetentionDays = 'keep' | 30 | 90 | 365

export const RETENTION_OPTIONS: readonly RetentionDays[] = ['keep', 30, 90, 365]

export interface RetentionPrefs {
  transcripts: RetentionDays
  extractedText: RetentionDays
}

/** Retention is off until someone turns it on. */
export function defaultRetention(): RetentionPrefs {
  return { transcripts: 'keep', extractedText: 'keep' }
}

export interface RetentionItem {
  id: string
  kind: RetentionKind
  /** The last time the reader opened it; retention counts from here, not from when the data was made. */
  lastOpenedAt: string
  /** A write that has not landed yet; retention skips the item rather than racing it. */
  queuedMutation?: boolean
}

export interface RetentionRun {
  removed: string[]
  skipped: string[]
  /** The summary line the notification centre shows; a run is a line, never a push. */
  summaryKey: string
  counts: { removed: number; skipped: number }
}

const DAY_MS = 24 * 60 * 60 * 1000

export function dueForRemoval(item: RetentionItem, prefs: RetentionPrefs, nowIso: string): boolean {
  const days = prefs[item.kind]
  if (days === 'keep') return false
  if (item.queuedMutation === true) return false
  const opened = Date.parse(item.lastOpenedAt)
  const now = Date.parse(nowIso)
  if (!Number.isFinite(opened) || !Number.isFinite(now)) return false
  return now - opened >= days * DAY_MS
}

/** A run reports what it did in one summary line, with the counts it removed and skipped. */
export function runRetention(
  items: readonly RetentionItem[],
  prefs: RetentionPrefs,
  nowIso: string,
): RetentionRun {
  const removed: string[] = []
  const skipped: string[] = []
  for (const item of items) {
    if (dueForRemoval(item, prefs, nowIso)) removed.push(item.id)
    else if (item.queuedMutation === true && prefs[item.kind] !== 'keep') skipped.push(item.id)
  }
  return {
    removed,
    skipped,
    summaryKey: removed.length > 0 ? 'l6.retention.removed' : 'l6.retention.nothingRemoved',
    counts: { removed: removed.length, skipped: skipped.length },
  }
}

/** Turning it off is not a restore, and the settings line says so. */
export function turnOff(prefs: RetentionPrefs, kind: RetentionKind): RetentionPrefs {
  return { ...prefs, [kind]: 'keep' }
}

export function offNoteKey(): string {
  return 'l6.retention.offNote'
}

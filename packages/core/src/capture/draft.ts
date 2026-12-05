/**
 * Crash and reload safety for unsaved capture text (spec 17.02, QCP-004).
 *
 * The draft is written at most every 500 ms while typing (rule 1). A restored draft is offered and
 * never saved to the inbox on its own (rule 2). A draft older than seven days is dropped with no
 * notice (rule 3), only one draft is kept per device and a new one replaces the old after a
 * confirm (rule 4), and a second restore in a row keeps the newer text (rule 5).
 *
 * Pure: the store passes the record and the clock in.
 */

/** QCP-004 rule 1: the write interval while typing. */
export const DRAFT_WRITE_INTERVAL_MS = 500

/** QCP-004 rule 3: a draft older than this is dropped. */
export const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export interface DraftRecord {
  text: string
  savedAt: number
}

export type DraftDecision =
  | { kind: 'write' }
  | { kind: 'skip'; waitMs: number }
  | { kind: 'drop'; reason: 'expired' }
  | { kind: 'offer'; text: string }

/** QCP-004 rule 1: a write is throttled, not debounced away. */
export function shouldWriteDraft(
  lastWriteAt: number,
  now: number,
): { write: boolean; waitMs: number } {
  const elapsed = now - lastWriteAt
  return elapsed >= DRAFT_WRITE_INTERVAL_MS
    ? { write: true, waitMs: 0 }
    : { write: false, waitMs: DRAFT_WRITE_INTERVAL_MS - elapsed }
}

/** QCP-004 rules 2 and 3: a fresh draft is offered, an expired one is dropped silently. */
export function restoreDecision(record: DraftRecord | null, now: number): DraftDecision {
  if (record === null) return { kind: 'skip', waitMs: 0 }
  if (now - record.savedAt > DRAFT_MAX_AGE_MS) return { kind: 'drop', reason: 'expired' }
  return { kind: 'offer', text: record.text }
}

/** QCP-004 rule 4: a second draft needs a confirm, and one record is kept per device. */
export function replaceNeedsConfirm(existing: DraftRecord | null): boolean {
  return existing !== null && existing.text.trim() !== ''
}

/** QCP-004 rule 5: when two restores collide, the newer text wins. */
export function newerDraft(a: DraftRecord, b: DraftRecord): DraftRecord {
  return b.savedAt >= a.savedAt ? b : a
}

/** QCP-004 rule 2: the offer line the box shows. */
export function restoredLine(): { template: 'capture.draft.restored'; autoSaved: false } {
  return { template: 'capture.draft.restored', autoSaved: false }
}

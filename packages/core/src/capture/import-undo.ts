/**
 * Import undo rules (spec 17.70 IRS-002), pure and shared by the route and the page.
 *
 * Every deck import creates exactly one NEW deck whose description is
 * `Imported (<kind>) on <YYYY-MM-DD>` (the importer writes it, see `/api/import`). That deck is the
 * whole record of an import, so undo needs no new table: the description says it was an import
 * and when, and every card of the deck came from that one file.
 *
 * Decisions, with the reason for each:
 * - The window is 7 days counted by calendar day. The description only carries the date, so the
 *   import day is day 0 and undo stays open through the whole of day 7 and is gone from day 8.
 *   That gives everybody the full seven days whatever time of day they imported.
 * - A deck whose description no longer matches the marker (the person edited it, or it was never
 *   an import) is NOT undoable. Deleting a deck the person has made their own on a guess is the
 *   one mistake this feature must not make.
 * - Reviewed cards (any review history) are protected. The caller counts them; with at least one
 *   the person chooses between keeping those cards (moved into a deck named
 *   {@link KEPT_DECK_NAME}) or deleting everything, and the default focus is never the delete.
 */

/** Days the Undo import button stays available after the import day. */
export const IMPORT_UNDO_DAYS = 7

/** The deck that receives reviewed cards when the person keeps them. */
export const KEPT_DECK_NAME = 'Kept from import'

/** What the importer wrote into the deck description. */
export interface ImportMarker {
  kind: 'apkg' | 'txt' | 'json'
  /** YYYY-MM-DD (UTC), the import day. */
  importedOn: string
}

const MARKER_RE = /^Imported \((apkg|txt|json)\) on (\d{4}-\d{2}-\d{2})$/
const DAY_MS = 24 * 60 * 60 * 1000

/** Read the import marker from a deck description, or null when it is not an import deck. */
export function parseImportMarker(description: string | null | undefined): ImportMarker | null {
  const m = MARKER_RE.exec((description ?? '').trim())
  if (!m) return null
  // A date like 2026-02-31 matches the shape but is not a day: treat it as no marker.
  const ms = Date.parse(`${m[2]}T00:00:00.000Z`)
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== m[2]) return null
  return { kind: m[1] as ImportMarker['kind'], importedOn: m[2]! }
}

/** True while `now` is still inside the undo window of an import made on `importedOn`. */
export function undoWindowOpen(importedOn: string, now: Date): boolean {
  const start = Date.parse(`${importedOn}T00:00:00.000Z`)
  if (!Number.isFinite(start)) return false
  // Open through the whole of day 7: closed from the start of day 8.
  return now.getTime() < start + (IMPORT_UNDO_DAYS + 1) * DAY_MS
}

export type ImportUndoPlan =
  | {
      allowed: true
      marker: ImportMarker
      /** What the dialog offers: just delete, or choose between keeping reviewed cards and deleting. */
      choice: 'delete' | 'keep-or-delete'
    }
  | { allowed: false; reason: 'not-an-import' | 'window-closed' }

/** Decide whether an import can be undone and which choice the person gets. */
export function planImportUndo(input: {
  description: string | null | undefined
  reviewedCount: number
  now: Date
}): ImportUndoPlan {
  const marker = parseImportMarker(input.description)
  if (!marker) return { allowed: false, reason: 'not-an-import' }
  if (!undoWindowOpen(marker.importedOn, input.now)) {
    return { allowed: false, reason: 'window-closed' }
  }
  return {
    allowed: true,
    marker,
    choice: input.reviewedCount > 0 ? 'keep-or-delete' : 'delete',
  }
}

/** How the person answered the dialog. `keep-reviewed` only makes sense with reviewed cards. */
export type ImportUndoMode = 'delete-all' | 'keep-reviewed'

/**
 * The last deck import, remembered on this device so the backup page can offer "Undo import"
 * after a reload (spec 17.70 IRS-002). Only ids, the name and the count are stored, never
 * content. The record is a convenience: the server decides again whether an undo is allowed, so
 * a stale or tampered record can at worst show a button whose action the server refuses.
 */
import { undoWindowOpen } from '@learning-hub/core/capture/import-undo'

const KEY = 'lh.import.last.v1'
/** Fired on `window` when the record changes, so an open panel updates without a reload. */
export const LAST_IMPORT_EVENT = 'lh:last-import-changed'

export interface LastImport {
  deckId: number
  deckName: string
  imported: number
  /** ISO time of the import. */
  at: string
}

function notify(): void {
  try {
    window.dispatchEvent(new Event(LAST_IMPORT_EVENT))
  } catch {
    // No window (server render): nothing to notify.
  }
}

/** Remember an import. A failed write (storage full or blocked) only loses the button. */
export function rememberLastImport(record: LastImport): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(record))
  } catch {
    // Storage can be full or blocked; the import itself already succeeded.
  }
  notify()
}

/** Forget the record (after an undo, or when the deck is gone). */
export function forgetLastImport(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // Nothing to forget if storage is blocked.
  }
  notify()
}

/** The remembered import while its 7-day window is open, else null. */
export function readLastImport(now: Date = new Date()): LastImport | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<LastImport>
    if (
      typeof v.deckId !== 'number' ||
      typeof v.deckName !== 'string' ||
      typeof v.imported !== 'number' ||
      typeof v.at !== 'string'
    ) {
      return null
    }
    return undoWindowOpen(v.at.slice(0, 10), now) ? (v as LastImport) : null
  } catch {
    return null
  }
}

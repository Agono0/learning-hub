/** Deleting a page (DSG-9001): one question naming the page, then ten seconds of undo. */

/** How long the undo stays offered after the page goes. */
export const DELETE_UNDO_MS = 10_000

/** True while the page can still come back with its blocks. */
export function canUndoPageDelete(elapsedMs: number): boolean {
  return elapsedMs >= 0 && elapsedMs <= DELETE_UNDO_MS
}

/** The share of the undo line still to run, so the bar empties as the ten seconds pass. */
export function undoShareLeft(elapsedMs: number): number {
  if (elapsedMs <= 0) return 1
  return Math.max(0, 1 - elapsedMs / DELETE_UNDO_MS)
}

/**
 * The queue and failure console (spec 17.07, CST-007).
 *
 * Each row shows kind, size, capture time, attempts and the error code in plain words. Retry works
 * per item and per selection up to fifty. Discard removes the item and says nothing was saved. A
 * parked item explains why retrying will not help, and the console never shows content.
 */

export const CONSOLE_SELECTION_MAX = 50

export interface ConsoleItem {
  id: string
  kind: string
  byteSize: number
  capturedAt: number
  attempts: number
  code: string | null
  state: 'pending' | 'parked' | 'failed'
}

/** A row with plain words for the code and no content (rules 1 and 5). */
export function consoleRow(item: ConsoleItem): {
  id: string
  kind: string
  byteSize: number
  capturedAt: number
  attempts: number
  words: string
  content: null
} {
  return {
    id: item.id,
    kind: item.kind,
    byteSize: item.byteSize,
    capturedAt: item.capturedAt,
    attempts: item.attempts,
    words: item.code === null ? 'capture.console.noError' : `capture.console.code.${item.code}`,
    content: null,
  }
}

/** Retry per item or per selection, and a selection stops at fifty (rule 2). */
export function retrySelection(ids: string[]): { retry: string[]; refused: number } {
  if (ids.length <= CONSOLE_SELECTION_MAX) return { retry: [...ids], refused: 0 }
  return { retry: ids.slice(0, CONSOLE_SELECTION_MAX), refused: ids.length - CONSOLE_SELECTION_MAX }
}

/** Discard removes the item and says nothing was saved (rule 3). */
export function discard(id: string): { removed: string; nothingSaved: true; template: string } {
  return { removed: id, nothingSaved: true, template: 'capture.console.discarded' }
}

/** A parked item says why a retry will not help (rule 4). */
export function parkedReason(item: ConsoleItem): { parked: boolean; reason: string | null } {
  if (item.state !== 'parked') return { parked: false, reason: null }
  return {
    parked: true,
    reason: item.code === null ? 'capture.console.parked' : `capture.console.parked.${item.code}`,
  }
}

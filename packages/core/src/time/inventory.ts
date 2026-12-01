/**
 * @file inventory.ts
 * @description Every timeout in the app, in one table (spec 16.59 TMP-001).
 *
 * A timeout nobody wrote down is a timeout nobody reviews, and the ones that matter are the ones a
 * reader meets at a bad moment: a session ending mid answer, a toast leaving before it is read, an undo
 * window that closed while they were looking for the button.
 *
 * This module is the table and the checks over it. Each entry carries its value, whether it can be
 * extended, whether it can be turned off safely, and the warning it gives before it fires. The twenty
 * second floor from the spec is a property checked here rather than a note in a document, so a later
 * entry cannot quietly ship with a two second warning.
 */

/** The shortest warning worth showing before a limit fires (rule 3). */
export const MIN_WARNING_MS = 20_000

/** One row of the table. */
export interface TimeoutEntry {
  /** Stable id, used by the settings that extend it. */
  id: string
  /** How long it lasts, or null when it does not run on a timer. */
  ms: number | null
  /** True when the reader can extend it. */
  extendable: boolean
  /** True when the reader can turn it off without losing anything. */
  canTurnOff: boolean
  /** How long before it fires the reader is warned; zero when there is nothing to warn about. */
  warningMs: number
}

/** Every timeout the app has, and what the reader can do about each one (rules 1 and 2). */
export const TIMEOUTS: Readonly<Record<string, TimeoutEntry>> = {
  session: {
    id: 'session',
    ms: 30 * 60_000,
    extendable: true,
    canTurnOff: false,
    warningMs: 120_000,
  },
  toast: { id: 'toast', ms: 4_200, extendable: true, canTurnOff: true, warningMs: 0 },
  undo: { id: 'undo', ms: 30_000, extendable: false, canTurnOff: false, warningMs: 0 },
  authCode: {
    id: 'authCode',
    ms: 10 * 60_000,
    extendable: true,
    canTurnOff: false,
    warningMs: 60_000,
  },
  autoLock: { id: 'autoLock', ms: 5 * 60_000, extendable: true, canTurnOff: true, warningMs: 0 },
}

/** The entry for a timeout, or null when nobody wrote it down. */
export function timeoutFor(id: string): TimeoutEntry | null {
  return TIMEOUTS[id] ?? null
}

/** True when an entry warns, but closer to firing than the twenty second floor allows (rule 3). */
export function warningTooShort(entry: TimeoutEntry): boolean {
  return entry.warningMs > 0 && entry.warningMs < MIN_WARNING_MS
}

/** The entries that break the floor, so a test can fail on the table rather than on a memory (rule 3). */
export function shortWarningIds(): string[] {
  return Object.values(TIMEOUTS)
    .filter(warningTooShort)
    .map((entry) => entry.id)
    .sort()
}

/** True when the reader can do something about a timeout: extend it or turn it off (rule 2). */
export function readerHasChoice(entry: TimeoutEntry): boolean {
  return entry.extendable || entry.canTurnOff
}

/** The entries the reader can change, which is what a settings screen lists. */
export function adjustableTimeouts(): TimeoutEntry[] {
  return Object.values(TIMEOUTS)
    .filter(readerHasChoice)
    .sort((a, b) => a.id.localeCompare(b.id))
}

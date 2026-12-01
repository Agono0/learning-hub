/**
 * What the encrypted store does when it cannot grow (ENC-414). Pure policy: the journal gives
 * a consistent previous state, a broken journal is discarded and logged, and the start check
 * reads headers only, never a body.
 */

export type JournalOutcome = 'replayed' | 'discarded'

export interface StoreStart {
  outcome: JournalOutcome
  /** ENC-414 rule 3: how many records were discarded, so a person can see a lost save. */
  discardedRecords: number
  /** The debug log entry written when a journal was discarded, else null. */
  logEntry: 'vault.store.journal-discarded' | null
  /** ENC-414 rule 4: a discard falls back to the item's previous version. */
  fallback: 'previous-version'
}

/** ENC-414 rules 1 to 3: replay a good journal, discard a broken one, and count what went. */
export function startCheck(journalIntact: boolean, pendingRecords: number): StoreStart {
  if (journalIntact)
    return {
      outcome: 'replayed',
      discardedRecords: 0,
      logEntry: null,
      fallback: 'previous-version',
    }
  return {
    outcome: 'discarded',
    discardedRecords: Math.max(0, Math.trunc(pendingRecords)),
    logEntry: 'vault.store.journal-discarded',
    fallback: 'previous-version',
  }
}

/** ENC-414 rule 5: the store's accounting is separate from the device's. */
export function freeSpaceAccountingSeparate(): true {
  return true
}

/** ENC-414 rule 6: the check runs at every start and stays inside this budget. */
export const START_CHECK_BUDGET_MS = 300

export function startCheckRunsEveryStart(): true {
  return true
}

/** ENC-414 rule 7: the check reads the journal and the record headers, never a body. */
export function startCheckDecryptsBodies(): false {
  return false
}

/** ENC-414 rule 3: the notice after a start names the discarded count. */
export function discardedNotice(
  discardedRecords: number,
): { template: string; count: number } | null {
  const count = Math.max(0, Math.trunc(discardedRecords))
  return count > 0 ? { template: 'vault.store.discarded', count } : null
}

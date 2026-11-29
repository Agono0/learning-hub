/**
 * DBS-314 import rollback rules, kept pure so a fake clock can test them.
 *
 * An import run records the ids it created and the timestamp (`stamp`) it gave
 * its rows. A rollback is offered for seven days. A row whose updated time is
 * later than the stamp was edited after the import; rollback refuses while any
 * such row exists unless the caller chooses to skip them.
 */
export const ROLLBACK_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

export interface RollbackRun {
  createdAt: number
  stamp: number
  rolledBackAt: number | null
}

export type RollbackStatus = 'available' | 'rolled_back' | 'expired'

export function rollbackStatus(run: RollbackRun, now: number): RollbackStatus {
  if (run.rolledBackAt !== null) return 'rolled_back'
  return now - run.createdAt > ROLLBACK_WINDOW_MS ? 'expired' : 'available'
}

/** Ids of imported rows edited after the import. Rows already gone are ignored. */
export function editedImportRows(
  run: Pick<RollbackRun, 'stamp'>,
  rows: { id: string; updatedAt: number; deletedAt: number | null }[],
): string[] {
  return rows.filter((r) => r.deletedAt === null && r.updatedAt > run.stamp).map((r) => r.id)
}

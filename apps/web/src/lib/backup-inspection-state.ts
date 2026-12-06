import type { BackupInspection } from '@learning-hub/db/backup'

export type { BackupInspection }
export type InspectionState =
  | { id: number; status: 'idle' | 'loading' }
  | { id: number; status: 'error'; error: string }
  | { id: number; status: 'ready'; inspection: BackupInspection }

export function startInspection(id: number): InspectionState {
  return { id, status: 'loading' }
}

export function finishInspection(
  state: InspectionState,
  id: number,
  result: { inspection: BackupInspection } | { error: string },
): InspectionState {
  if (state.id !== id || state.status !== 'loading') return state
  return 'error' in result
    ? { id, status: 'error', error: result.error }
    : { id, status: 'ready', inspection: result.inspection }
}

export function canRestoreBackup(state: InspectionState, busy: boolean): boolean {
  return (
    state.status === 'ready' &&
    !busy &&
    state.inspection.unavailableTables.length === 0 &&
    state.inspection.integrity.status !== 'mismatch'
  )
}

export function confirmsReplace(value: string): boolean {
  return value === 'REPLACE'
}

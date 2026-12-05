import { describe, expect, it } from 'vitest'
import {
  canRestoreBackup,
  confirmsReplace,
  finishInspection,
  startInspection,
  type BackupInspection,
  type InspectionState,
} from '../src/lib/backup-inspection-state'

const inspection: BackupInspection = {
  version: 1,
  exportedAt: '',
  incomingRows: 0,
  tables: [],
  omittedLocalTables: [],
  unavailableTables: [],
  integrity: { status: 'absent', checked: 0, mismatched: [] },
}
describe('backup inspection identity and action gates', () => {
  it('enables actions only after the matching inspection returns', () => {
    const loading = startInspection(1)
    expect(canRestoreBackup(loading, false)).toBe(false)
    const ready = finishInspection(loading, 1, { inspection })
    expect(canRestoreBackup(ready, false)).toBe(true)
    expect(canRestoreBackup(ready, true)).toBe(false)
  })
  it('rejects an old response after a file, passphrase or request changes', () => {
    const changed: InspectionState = { id: 2, status: 'idle' }
    expect(finishInspection(changed, 1, { inspection })).toBe(changed)
    const loading = startInspection(3)
    expect(finishInspection(loading, 1, { error: 'old error' })).toBe(loading)
    expect(canRestoreBackup(changed, false)).toBe(false)
  })
  it('requires retry after failure and ignores duplicate completion', () => {
    const failed = finishInspection(startInspection(1), 1, { error: 'wrong passphrase' })
    expect(canRestoreBackup(failed, false)).toBe(false)
    expect(finishInspection(failed, 1, { inspection })).toBe(failed)
    expect(canRestoreBackup(finishInspection(startInspection(2), 2, { inspection }), false)).toBe(
      true,
    )
  })
  it('blocks known unavailable populated tables', () => {
    expect(
      canRestoreBackup(
        finishInspection(startInspection(1), 1, {
          inspection: { ...inspection, unavailableTables: ['notes'] },
        }),
        false,
      ),
    ).toBe(false)
  })
  it('blocks a file that failed its integrity check', () => {
    expect(
      canRestoreBackup(
        finishInspection(startInspection(1), 1, {
          inspection: {
            ...inspection,
            integrity: { status: 'mismatch', checked: 3, mismatched: ['notes'] },
          },
        }),
        false,
      ),
    ).toBe(false)
  })
  it('requires the exact destructive confirmation word', () => {
    for (const text of ['', 'replace', ' REPLACE', 'REPLACE ', 'yes'])
      expect(confirmsReplace(text)).toBe(false)
    expect(confirmsReplace('REPLACE')).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { cloudCopyState, scanBackupFile } from '../src/backup-legacy-scan/index'

const watched = ['a_table', 'b_table']

describe('scanBackupFile', () => {
  it('flags a file where a watched table has rows and counts them', () => {
    const r = scanBackupFile({ tables: { a_table: [{}, {}], b_table: [{}], other: [{}] } }, watched)
    expect(r).toEqual({ status: 'flagged', flaggedTables: 2, flaggedRows: 3 })
  })
  it('is clean when watched tables are missing or empty', () => {
    expect(scanBackupFile({ tables: { a_table: [], other: [{}] } }, watched).status).toBe('clean')
    expect(scanBackupFile({ tables: {} }, watched).status).toBe('clean')
  })
  it('does not call an unreadable file clean', () => {
    for (const bad of [null, 'x', 5, [], {}, { tables: [] }, { tables: 'x' }]) {
      expect(scanBackupFile(bad, watched).status).toBe('unreadable')
    }
  })
  it('does not call an encrypted file clean', () => {
    expect(scanBackupFile({ anything: 1 }, watched, { encrypted: true }).status).toBe('encrypted')
  })
  it('a non-array value for a watched table is not counted', () => {
    expect(scanBackupFile({ tables: { a_table: { length: 9 } } }, watched).status).toBe('clean')
  })
  it('the result carries no table names or row content', () => {
    const r = scanBackupFile({ tables: { a_table: [{ secret: 'x' }] } }, watched)
    expect(Object.keys(r).sort()).toEqual(['flaggedRows', 'flaggedTables', 'status'])
  })
})

describe('cloudCopyState', () => {
  const base = {
    provider: 'webdav',
    encryptionEnabled: false,
    lastSyncedAt: '2026-11-01T00:00:00Z',
  }
  it('covers every state', () => {
    expect(cloudCopyState({ ...base, provider: 'none' })).toBe('not_configured')
    expect(cloudCopyState({ ...base, lastSyncedAt: null })).toBe('never_synced')
    expect(cloudCopyState({ ...base, encryptionEnabled: true })).toBe('protected')
    expect(cloudCopyState(base)).toBe('treat_as_exposed')
  })
})

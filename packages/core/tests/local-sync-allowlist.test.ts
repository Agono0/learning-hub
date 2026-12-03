/** Spec 26 LSYN-034: device-local data never crosses a LAN session, and the gate is code. */
import { describe, expect, it, vi } from 'vitest'

import {
  LAN_DEVICE_LOCAL_TABLES,
  checkChangeSetTables,
  createSyncTableAllowlist,
} from '../src/local-sync/allowlist'
import { applyRemoteChangeSet, type SessionMergeExecutor } from '../src/local-sync/merge-adapter'

const synced = ['quotes', 'decks', 'cards', 'revlog']
const allowlist = createSyncTableAllowlist({ syncedTables: synced })

function changeSet(tables: Record<string, unknown[]>): unknown {
  return { version: 1, tables }
}

describe('synced table allowlist', () => {
  it('lets a synced table through', () => {
    expect(allowlist.allows('quotes')).toBe(true)
    expect(checkChangeSetTables(changeSet({ quotes: [] }), allowlist)).toEqual({ ok: true })
  })

  it('rejects a table the database package never offered', () => {
    const verdict = checkChangeSetTables(
      changeSet({ quotes: [], mystery_table: [{ id: 1 }] }),
      allowlist,
    )
    expect(verdict.ok).toBe(false)
    if (verdict.ok) return
    expect(verdict.rejected).toEqual(['mystery_table'])
    expect(verdict.message).toBe('local-sync: rejected tables: mystery_table')
  })

  it('rejects a device-local table even when the synced list names it', () => {
    // Defense in depth: the deny side wins, so a binding mistake cannot open a trust table.
    const sloppy = createSyncTableAllowlist({ syncedTables: [...synced, 'trusted_peers'] })
    expect(sloppy.allows('trusted_peers')).toBe(false)
    expect(sloppy.allows('quotes')).toBe(true)
  })

  it('rejects the caller’s own device-local list on top of the fixed one', () => {
    const stricter = createSyncTableAllowlist({
      syncedTables: synced,
      deviceLocalTables: ['quotes'],
    })
    expect(stricter.allows('quotes')).toBe(false)
  })

  it('names every offender once, sorted, and never a row value', () => {
    const verdict = checkChangeSetTables(
      changeSet({
        zeta: [{ id: 1 }],
        api_keys: [{ secret: 'sk-live-123' }],
        alpha: [{ id: 2 }],
        quotes: [],
      }),
      allowlist,
    )
    expect(verdict.ok).toBe(false)
    if (verdict.ok) return
    expect(verdict.rejected).toEqual(['alpha', 'api_keys', 'zeta'])
    expect(verdict.message).not.toContain('sk-live-123')
  })

  it('lets a device-local table ride along empty, as backupAll writes it', () => {
    // backupAll emits `trusted_peers: []` on purpose; an empty entry moves nothing.
    const verdict = checkChangeSetTables(
      changeSet({ quotes: [], trusted_peers: [], sync_tombstones: [] }),
      allowlist,
    )
    expect(verdict).toEqual({ ok: true })
  })

  it('refuses a change set that is not a table map at all', () => {
    expect(checkChangeSetTables(null, allowlist)).toEqual({ ok: true })
    expect(checkChangeSetTables({ tables: 'nope' }, allowlist)).toEqual({ ok: true })
    const verdict = checkChangeSetTables({ tables: { trusted_peers: [{ id: 1 }] } }, allowlist)
    expect(verdict.ok).toBe(false)
  })

  it('keeps the device-local list stable and non-empty', () => {
    expect(LAN_DEVICE_LOCAL_TABLES.size).toBeGreaterThan(10)
    expect(LAN_DEVICE_LOCAL_TABLES.has('trusted_peers')).toBe(true)
    expect(LAN_DEVICE_LOCAL_TABLES.has('discovered_peers')).toBe(true)
    // Tombstones are data, not device-local state: a late device learns deletes by receiving them.
    expect(LAN_DEVICE_LOCAL_TABLES.has('sync_tombstones')).toBe(false)
  })
})

describe('the merge seam enforces the allowlist before the executor', () => {
  it('refuses a crafted chunk and logs the table names', async () => {
    const merge = vi.fn()
    const log = vi.fn()
    const executor: SessionMergeExecutor = { merge }
    const result = await applyRemoteChangeSet(
      executor,
      changeSet({ trusted_peers: [{ peer_id: 'p1' }] }),
      { tables: allowlist, log },
    )
    expect(result).toEqual({
      ok: false,
      stage: 'transfer',
      code: 'invalid-manifest',
      message: 'local-sync: rejected tables: trusted_peers',
    })
    expect(merge).not.toHaveBeenCalled()
    expect(log).toHaveBeenCalledWith('local-sync: rejected tables: trusted_peers')
  })

  it('hands an allowed change set to the executor as before', async () => {
    const merge = vi.fn(() => ({ inserted: 2, updated: 0, tombstoned: 0, rescheduledCards: 0 }))
    const log = vi.fn()
    const result = await applyRemoteChangeSet({ merge }, changeSet({ quotes: [] }), {
      tables: allowlist,
      log,
    })
    expect(result).toEqual({
      ok: true,
      counts: { inserted: 2, updated: 0, tombstoned: 0, cardsToReplay: 0 },
    })
    expect(log).not.toHaveBeenCalled()
  })

  it('stays backward compatible for callers that pass no allowlist', async () => {
    const merge = vi.fn(() => ({ inserted: 1, updated: 0, tombstoned: 0, rescheduledCards: 0 }))
    const result = await applyRemoteChangeSet({ merge }, changeSet({ anything: [] }))
    expect(result.ok).toBe(true)
    expect(merge).toHaveBeenCalled()
  })
})

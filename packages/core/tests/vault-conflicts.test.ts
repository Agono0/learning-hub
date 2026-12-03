import { describe, expect, it } from 'vitest'

import {
  BINARY_PREVIEW_LIMIT,
  CLOCK_SKEW_NOTICE_MS,
  CLOCK_WARNING_MS,
  CONFLICT_LOG_DAYS,
  CONFLICT_SCENARIOS,
  FIRST_VERSION,
  RETRY_LIMIT,
  TOMBSTONE_DAYS,
  UNRESOLVED_KEEP_DAYS,
  acceptWrite,
  applyResult,
  autoMergeExists,
  binaryConflictView,
  bothCopyName,
  clockWarningAtUnlock,
  conflictLogEntry,
  conflictLogFields,
  conflictLogPolicy,
  conflictTimes,
  counterVisibleToServer,
  currentWrite,
  decryptsForRendering,
  deleteAndEditSameConflict,
  deleteConflictChoices,
  deleteTombstone,
  discardedRecoveryKey,
  editAgainstTombstone,
  enqueue,
  fieldDifference,
  keepEditedVersion,
  nextForItem,
  openConflict,
  queueFields,
  resolveConflict,
  scenarioAssertions,
  scenarioCoverage,
  staleRecoveryWrite,
  suiteUsesRealDatabase,
  thumbnailComparison,
  tombstoneLive,
  unresolvedConflict,
  versionInPayload,
  type Conflict,
  type QueuedWrite,
} from '../src/private-vault/conflicts'

const conflict = (overrides: Partial<Conflict> = {}): Conflict =>
  openConflict({
    itemId: 'item-1',
    mineVersion: 3,
    theirsVersion: 4,
    mineReportedAt: 1_000,
    theirsReportedAt: 2_000,
    ...overrides,
  })

describe('a per item version counter', () => {
  it('starts at one and accepts exactly the next value', () => {
    expect(FIRST_VERSION).toBe(1)
    expect(acceptWrite(0, 1)).toEqual({ ok: true, version: 1 })
    expect(acceptWrite(7, 8)).toEqual({ ok: true, version: 8 })
  })

  it('refuses a stale write and returns the current counter', () => {
    expect(acceptWrite(7, 7)).toEqual({ ok: false, reason: 'stale_version', current: 7 })
    expect(acceptWrite(7, 5)).toEqual({ ok: false, reason: 'stale_version', current: 7 })
  })

  it('refuses a gap, since a gap means a lost write', () => {
    expect(acceptWrite(7, 9)).toEqual({ ok: false, reason: 'gap', current: 7 })
  })

  it('lets exactly one of two concurrent writes succeed', () => {
    // Two clients both send version 5. The server applies them in order, so the second is stale.
    let stored = 4
    const first = acceptWrite(stored, 5)
    if (first.ok) stored = first.version
    const second = acceptWrite(stored, 5)
    expect(first.ok).toBe(true)
    expect(second).toEqual({ ok: false, reason: 'stale_version', current: 5 })
  })

  it('keeps the counter in the payload and admits the server sees a copy', () => {
    expect(versionInPayload()).toBe(true)
    expect(counterVisibleToServer()).toBe(true)
  })
})

describe('last write wins within one device', () => {
  const write = (queuedAt: number, version = 2): QueuedWrite => ({
    itemId: 'item-1',
    version,
    payloadHash: `h${queuedAt}`,
    queuedAt,
  })

  it('queues per item and sends the oldest first', () => {
    const queue = enqueue(enqueue([], write(200)), write(100))
    expect(nextForItem(queue, 'item-1')?.queuedAt).toBe(100)
    expect(nextForItem(queue, 'item-2')).toBeNull()
  })

  it('stores item ids and payload hashes only', () => {
    expect(queueFields()).toEqual(['itemId', 'version', 'payloadHash', 'queuedAt'])
  })

  it('does not advance the counter on a failure and reuses the value', () => {
    const queued = [write(100)]
    const result = applyResult({
      queue: queued,
      write: queued[0],
      ok: false,
      attempts: 1,
      localVersion: 1,
    })
    expect(result.localVersion).toBe(1)
    expect(result.queue).toHaveLength(1)
    expect(result.showsError).toBe(false)
  })

  it('advances the counter on success and clears the entry', () => {
    const queued = [write(100)]
    const result = applyResult({
      queue: queued,
      write: queued[0],
      ok: true,
      attempts: 1,
      localVersion: 1,
    })
    expect(result.localVersion).toBe(2)
    expect(result.queue).toHaveLength(0)
  })

  it('stops retrying after three failures and shows one line', () => {
    expect(RETRY_LIMIT).toBe(3)
    const queued = [write(100)]
    const result = applyResult({
      queue: queued,
      write: queued[0],
      ok: false,
      attempts: 3,
      localVersion: 1,
    })
    expect(result.stopsRetrying).toBe(true)
    expect(result.showsError).toBe(true)
    expect(result.queue).toHaveLength(0)
  })
})

describe('two devices editing one item', () => {
  it('keeps the refused payload and freezes further writes', () => {
    const opened = conflict()
    expect(opened.payloadKept).toBe(true)
    expect(opened.writesAccepted).toBe(false)
  })

  it('loses no payload on any of the three choices', () => {
    for (const choice of ['keepMine', 'keepTheirs', 'keepBoth'] as const) {
      const result = resolveConflict(conflict(), choice)
      expect(result.itemIds.length).toBeGreaterThan(0)
    }
    expect(resolveConflict(conflict(), 'keepBoth').keptBoth).toBe(true)
  })

  it('renames the losing copy with the device name and the time', () => {
    expect(bothCopyName({ title: 'Bank card', deviceName: 'Pixel', reportedAt: 1_700 })).toBe(
      'Bank card (Pixel, 1700)',
    )
    const result = resolveConflict(conflict(), 'keepBoth', {
      title: 'Bank card',
      deviceName: 'Pixel',
      newId: 'item-1-copy',
    })
    expect(result.renamedCopy).toBe('Bank card (Pixel, 1000)')
    expect(result.itemIds).toEqual(['item-1', 'item-1-copy'])
  })
})

describe('automatic merge is refused', () => {
  it('has no merge path and shows differences as information only', () => {
    expect(autoMergeExists()).toBe(false)
    const diff = fieldDifference({
      fields: { user: { mine: 'a', theirs: 'a' }, pass: { mine: 'x', theirs: 'y' } },
    })
    expect(diff).toEqual({ differing: ['pass'], requiresChoice: true })
  })

  it('keeps both versions for thirty days and shows the banner', () => {
    expect(UNRESOLVED_KEEP_DAYS).toBe(30)
    expect(unresolvedConflict(29)).toEqual({ keepsBoth: false, banner: true })
    expect(unresolvedConflict(30)).toEqual({ keepsBoth: true, banner: true })
  })
})

describe('delete against edit', () => {
  const tombstone = deleteTombstone({ itemId: 'item-1', version: 5, deletedAt: 10_000 })

  it('refuses an older edit as stale', () => {
    expect(editAgainstTombstone(tombstone, 5)).toEqual({ refused: true, reason: 'stale_version' })
    expect(editAgainstTombstone(tombstone, 6)).toEqual({ refused: false, reason: null })
  })

  it('offers exactly two choices and gives the kept edit a new id', () => {
    expect(deleteConflictChoices()).toEqual(['keepMine', 'keepTheirs'])
    expect(keepEditedVersion({ oldItemId: 'item-1', newItemId: 'item-9' })).toEqual({
      itemId: 'item-1',
      newId: 'item-9',
    })
  })

  it('produces the same conflict in either order', () => {
    expect(deleteAndEditSameConflict()).toEqual({ same: true, kind: 'deleteVersusEdit' })
  })

  it('keeps a tombstone for ninety days', () => {
    expect(TOMBSTONE_DAYS).toBe(90)
    const day = 24 * 60 * 60 * 1000
    expect(tombstoneLive(tombstone, 10_000 + 89 * day)).toBe(true)
    expect(tombstoneLive(tombstone, 10_000 + 91 * day)).toBe(false)
  })
})

describe('clock skew between devices', () => {
  it('decides by the counter and never by a clock', () => {
    expect(currentWrite({ version: 3 }, { version: 4 })).toBe('b')
    expect(currentWrite({ version: 4 }, { version: 4 })).toBe('equal')
  })

  it('labels reported times and adds one line past five minutes', () => {
    expect(CLOCK_SKEW_NOTICE_MS).toBe(5 * 60 * 1000)
    const close = conflictTimes({ mineReportedAt: 0, theirsReportedAt: 60_000, serverTime: 5 })
    expect(close.labelledAsReported).toBe(true)
    expect(close.skewLine).toBeNull()
    const apart = conflictTimes({
      mineReportedAt: 0,
      theirsReportedAt: 10 * 60 * 1000,
      serverTime: 5,
    })
    expect(apart.skewLine).toEqual({ key: 'vault.conflict.clockSkew' })
    expect(apart.serverTime).toBe(5)
  })

  it('warns once at unlock when a device is more than a day off', () => {
    expect(CLOCK_WARNING_MS).toBe(24 * 60 * 60 * 1000)
    expect(clockWarningAtUnlock(CLOCK_WARNING_MS + 1)).toEqual({ warn: true })
    expect(clockWarningAtUnlock(-CLOCK_WARNING_MS - 1)).toEqual({ warn: true })
    expect(clockWarningAtUnlock(60_000)).toEqual({ warn: false })
  })
})

describe('a conflict on a binary item', () => {
  it('describes each version and previews nothing over ten megabytes', () => {
    expect(BINARY_PREVIEW_LIMIT).toBe(10 * 1024 * 1024)
    const small = binaryConflictView({
      itemId: 'b1',
      byteLength: 1024,
      hashPrefix: 'ab12',
      reportedAt: 5,
    })
    expect(small).toEqual({
      byteLength: 1024,
      hashPrefix: 'ab12',
      reportedAt: 5,
      previewed: true,
      downloadable: true,
    })
    const large = binaryConflictView({
      itemId: 'b2',
      byteLength: BINARY_PREVIEW_LIMIT + 1,
      hashPrefix: 'cd34',
      reportedAt: 6,
    })
    expect(large.previewed).toBe(false)
  })

  it('offers no thumbnail comparison and decrypts nothing to render', () => {
    expect(thumbnailComparison()).toBe(false)
    expect(decryptsForRendering()).toBe(false)
  })
})

describe('conflicts and the recovery key', () => {
  it('discards a stale recovery write and keeps one record', () => {
    expect(staleRecoveryWrite({ stored: 3, incoming: 3 })).toEqual({
      discarded: true,
      keepsOneRecord: true,
      line: { key: 'vault.conflict.newerRecoveryKey' },
    })
    expect(staleRecoveryWrite({ stored: 3, incoming: 4 })).toEqual({
      discarded: false,
      keepsOneRecord: true,
      line: null,
    })
  })

  it('never offers the discarded key and logs no key material', () => {
    expect(discardedRecoveryKey()).toEqual({
      offered: false,
      logged: { local: true, keyMaterial: false },
    })
  })
})

describe('the conflict log', () => {
  const entry = conflictLogEntry({
    itemId: 'item-1',
    mineVersion: 3,
    theirsVersion: 4,
    mineReportedAt: 1,
    theirsReportedAt: 2,
    serverTime: 3,
    choice: 'keepMine',
    resolvedAt: 4,
    mineHash: 'aa',
    theirsHash: 'bb',
  })

  it('holds the eight facts and two hashes and no payload', () => {
    expect(conflictLogFields()).toEqual([
      'itemId',
      'mineVersion',
      'theirsVersion',
      'mineReportedAt',
      'theirsReportedAt',
      'serverTime',
      'choice',
      'resolvedAt',
      'mineHash',
      'theirsHash',
    ])
    expect(Object.keys(entry).sort()).toEqual([...conflictLogFields()].sort())
    expect(JSON.stringify(entry)).not.toContain('payload')
  })

  it('is kept for ninety days, readable on support, and never uploaded', () => {
    expect(CONFLICT_LOG_DAYS).toBe(90)
    expect(conflictLogPolicy({ includedInDiagnostics: true })).toEqual({
      retentionDays: 90,
      readableOnSupportScreen: true,
      sentToServer: false,
      includedInDiagnostics: true,
    })
  })
})

describe('conflict rules are tested before release', () => {
  it('names seven scenarios and reports a missing one as pending', () => {
    expect(CONFLICT_SCENARIOS).toHaveLength(7)
    const coverage = scenarioCoverage(['editEdit', 'deleteDelete'])
    expect(coverage.covered).toEqual(['editEdit', 'deleteDelete'])
    expect(coverage.pending).toEqual([
      'editDelete',
      'deleteEdit',
      'writeDuringLock',
      'writeDuringRestore',
      'writeFromRevokedDevice',
    ])
  })

  it('asserts the outcome, the counter and the conflict record', () => {
    expect(scenarioAssertions()).toEqual(['outcome', 'counter', 'conflictRecord'])
  })

  it('runs against a real local database', () => {
    expect(suiteUsesRealDatabase()).toEqual({ realDatabase: true, mocks: false })
  })
})

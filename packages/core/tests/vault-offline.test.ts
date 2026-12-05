import { describe, expect, it } from 'vitest'

import {
  EMPTY_COPY,
  LOCAL_ID_PREFIX,
  OFFLINE_CONFLICT_RULE,
  OFFLINE_LIMITS,
  OFFLINE_SHARE_OFFERED,
  QUEUE_CAP,
  QUEUE_ENTRY_FIELDS,
  QUEUE_WARN_RATIO,
  applyEntry,
  applyRemoteRemoval,
  canEditOffline,
  canReadOffline,
  canShareOffline,
  copyAfterSync,
  discard,
  drainQueue,
  enqueue,
  isLocalId,
  localId,
  localLockWorksOffline,
  makeQueueEntry,
  mapLocalId,
  mergesFields,
  offlineBanner,
  remoteLockAppliesOffline,
  remoteLockBanner,
  resolveId,
  resumeFrom,
  shareOffline,
  unlockOffline,
  type ItemState,
  type QueueEntry,
} from '../src/private-vault/offline'

const at = 1_700_000_000_000
const copy = { hasCopy: true, complete: true, lastSyncedAt: at }

function entry(id: string, baseVersion: number, atOffset = 0): QueueEntry {
  return makeQueueEntry({
    id,
    itemId: 'item-1',
    changes: { body: `edit-${id}` },
    baseVersion,
    at: at + atOffset,
  })
}

const item: ItemState = { id: 'item-1', version: 3, fields: { body: 'original' } }

describe('offline: the unlock', () => {
  it('unlocks against the local copy with no network and shows the last sync time', () => {
    const result = unlockOffline(copy, 'ok', at + 1000)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.offline).toBe(true)
    expect(result.banner.params.lastSyncedAt).toBe(at)
    expect(result.localEvent).toEqual({ kind: 'unlock', at: at + 1000 })
  })

  it('refuses a wrong key locally', () => {
    const result = unlockOffline(copy, 'wrong', at)
    expect(result).toMatchObject({ ok: false, error: 'wrong_key' })
  })

  it('refuses a device with no copy and names the other devices', () => {
    const fresh = unlockOffline(EMPTY_COPY, 'ok', at, ['phone', 'laptop'])
    expect(fresh).toMatchObject({ ok: false, error: 'no_copy' })
    if (fresh.ok) return
    expect(fresh.line.key).toBe('vault.offline.needsOneOnlineSignIn')
    expect(fresh.line.params?.devices).toBe('phone, laptop')
  })

  it('keeps no partial copy', () => {
    const failed = copyAfterSync(EMPTY_COPY, 'failed', at)
    expect(failed).toEqual(EMPTY_COPY)
    const complete = copyAfterSync(EMPTY_COPY, 'complete', at)
    expect(complete).toEqual({ hasCopy: true, complete: true, lastSyncedAt: at })
    expect(unlockOffline({ ...complete, complete: false }, 'ok', at)).toMatchObject({
      ok: false,
      error: 'no_copy',
    })
  })
})

describe('offline: the queue', () => {
  it('queues the four fields plus the seal', () => {
    const queued = entry('q1', 3)
    expect(Object.keys(queued).sort()).toEqual([...QUEUE_ENTRY_FIELDS].sort())
    expect(queued.sealedUnder).toBe('vault-key')
    expect(queued.baseVersion).toBe(3)
    expect(queued.at).toBe(at)
  })

  it('applies an entry whose base version still matches', () => {
    const outcome = applyEntry(item, entry('q1', 3))
    expect(outcome.kind).toBe('applied')
    if (outcome.kind !== 'applied') return
    expect(outcome.item.version).toBe(4)
    expect(outcome.item.fields.body).toBe('edit-q1')
    expect(item.version).toBe(3)
  })

  it('turns a version miss into a conflict and never merges a field', () => {
    const outcome = applyEntry({ ...item, version: 4 }, entry('q1', 3))
    expect(outcome.kind).toBe('conflict')
    if (outcome.kind !== 'conflict') return
    expect(outcome.currentVersion).toBe(4)
    expect(outcome.baseVersion).toBe(3)
    expect(outcome.view).toEqual({ key: 'vault.offline.conflictView' })
    expect(mergesFields()).toBe(false)
  })

  it('refuses a new edit at the cap and warns at eighty percent', () => {
    expect(QUEUE_CAP).toBe(500)
    expect(QUEUE_WARN_RATIO).toBe(0.8)
    const full = Array.from({ length: QUEUE_CAP }, (_, index) => entry(`q${index}`, 3, index))
    expect(enqueue(full, entry('extra', 3))).toEqual({
      ok: false,
      error: 'cap_reached',
      line: { key: 'vault.offline.queueFull' },
    })
    expect(enqueue([], entry('one', 3)).ok).toBe(true)
    expect(offlineBanner(copy, 399).warn).toBe(false)
    expect(offlineBanner(copy, 400).warn).toBe(true)
    expect(offlineBanner(copy, 500).full).toBe(true)
    expect(offlineBanner(copy, 0, at + 120_000).params.minutesSince).toBe(2)
  })

  it('needs a confirmation to discard a queued edit', () => {
    expect(discard([entry('q1', 3)], 'q1', false)).toEqual({
      ok: false,
      error: 'confirmation_required',
    })
    const ok = discard([entry('q1', 3)], 'q1', true)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.queue).toHaveLength(0)
  })
})

describe('offline: the drain', () => {
  it('applies in time order so a second edit of one item conflicts', () => {
    const queue = [entry('q2', 3, 2000), entry('q1', 3, 1000)]
    const result = drainQueue({ 'item-1': item }, queue)
    expect(result.applied).toBe(1)
    expect(result.conflicted.map((e) => e.id)).toEqual(['q2'])
    expect(result.items['item-1'].version).toBe(4)
    expect(result.report.params).toEqual({ applied: 1, conflicted: 1, remaining: 0 })
  })

  it('stops on a failed entry and leaves the rest queued', () => {
    const queue = [entry('q1', 3, 1000), entry('q2', 4, 2000), entry('q3', 5, 3000)]
    const result = drainQueue({ 'item-1': item }, queue, { failAtEntryId: 'q2' })
    expect(result.stopped).toBe(true)
    expect(result.applied).toBe(1)
    expect(result.remaining.map((e) => e.id)).toEqual(['q2', 'q3'])
  })

  it('makes an edit made during the drain wait for the next pass', () => {
    const result = drainQueue({ 'item-1': item }, [entry('q1', 3, 1000)], {
      appendedDuringDrain: [entry('q9', 4, 1500)],
    })
    expect(result.appended.map((e) => e.id)).toEqual(['q9'])
    expect(result.applied).toBe(1)
  })

  it('resumes from the first unapplied entry', () => {
    const queue = [entry('q1', 3, 1000), entry('q2', 4, 2000)]
    expect(resumeFrom(queue, ['q1'])?.id).toBe('q2')
    expect(resumeFrom(queue, ['q1', 'q2'])).toBeNull()
  })
})

describe('offline: local ids', () => {
  it('prefixes a local id and maps it to a real one after sync', () => {
    const local = localId('abc')
    expect(local).toBe(`${LOCAL_ID_PREFIX}abc`)
    expect(isLocalId(local)).toBe(true)
    expect(isLocalId('srv-1')).toBe(false)
    const map = mapLocalId({}, local, 'srv-1')
    expect(resolveId(map, local)).toBe('srv-1')
    expect(resolveId(map, 'srv-1')).toBe('srv-1')
  })

  it('refuses a share offline and names the network', () => {
    expect(canShareOffline()).toBe(false)
    expect(OFFLINE_SHARE_OFFERED).toBe(false)
    expect(shareOffline()).toEqual({
      ok: false,
      error: 'offline',
      line: { key: 'vault.offline.shareNeedsNetwork' },
    })
    expect(canReadOffline()).toBe(true)
    expect(canEditOffline()).toBe(true)
  })
})

describe('offline: locks and limits', () => {
  it('keeps the local locks and waits for the network on a remote one', () => {
    expect(localLockWorksOffline()).toBe(true)
    expect(remoteLockAppliesOffline()).toBe(false)
    expect(remoteLockBanner()).toEqual({ key: 'vault.offline.remoteLockUnchecked' })
    expect(applyRemoteRemoval()).toEqual({ locksAtOnce: true })
  })

  it('states seven limits and resolves a conflict for security', () => {
    expect(OFFLINE_LIMITS).toHaveLength(7)
    expect(new Set(OFFLINE_LIMITS).size).toBe(7)
    expect(OFFLINE_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})

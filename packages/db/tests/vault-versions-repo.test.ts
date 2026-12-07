/**
 * The versions a private vault item keeps, at the repository (spec 27.39 ENC-380 to ENC-389,
 * ENC-1076 to ENC-1083).
 *
 * What is asserted here is the part the panel used to own alone: the count is applied where the rows
 * are written, a pin past the limit is refused by the store and not only by the screen, a sync is
 * idempotent by version number so a retry cannot fork a list, and a deleted item takes its versions
 * with it. The rows are ciphertext to this layer - `bytes` is a stored size and `fingerprint` is a
 * keyed hash - so nothing here can open a body, and the tests never pretend to.
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  MAX_VERSIONS_PER_ITEM,
  MIN_VERSIONS_PER_ITEM,
  PINNED_VERSIONS_LIMIT,
} from '@learning-hub/core/private-vault/versions'
import { initDb } from '../src/index'
import {
  countItemVersions,
  deleteItemHistory,
  getItemVersion,
  historyLimit,
  itemHistory,
  listItemVersions,
  setHistoryLimit,
  setVersionPin,
  syncItemVersions,
  toVersionRecord,
  type SealedVersionInput,
  type VaultItemRef,
} from '../src/repos/vault-versions'

let dir = ''
const ACTOR = 'actor-1'

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'lh-vault-versions-'))
  initDb({ path: join(dir, 'db.sqlite') })
})

afterAll(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** A distinct item per test, so one case cannot pass on another's rows. */
function ref(itemId: string): VaultItemRef {
  return { workspaceId: 'ws-1', vaultId: 'vault-1', itemId }
}

function version(n: number, overrides: Partial<SealedVersionInput> = {}): SealedVersionInput {
  return {
    version: n,
    savedAt: 1_700_000_000_000 + n * 1_000,
    author: 'Ag Lok',
    fingerprint: `fp-${n}`,
    bytes: 64,
    iv: `iv-${n}`,
    ciphertext: `ct-${n}`,
    wrappedKeyIv: `wkiv-${n}`,
    wrappedKey: `wk-${n}`,
    ...overrides,
  }
}

describe('syncItemVersions', () => {
  it('writes what the item does not hold and skips what it does', () => {
    const item = ref('sync-basic')
    const first = syncItemVersions(item, [version(1), version(2)], { limit: 200 })
    expect(first.imported).toEqual([1, 2])
    expect(first.skipped).toEqual([])
    expect(first.count).toBe(2)

    // A retry after a dropped connection must write nothing twice.
    const retry = syncItemVersions(item, [version(1), version(2), version(3)], { limit: 200 })
    expect(retry.imported).toEqual([3])
    expect(retry.skipped).toEqual([1, 2])
    expect(countItemVersions(item)).toBe(3)
  })

  it('reports a number whose body disagrees with the row it holds, and writes nothing', () => {
    const item = ref('sync-conflict')
    syncItemVersions(item, [version(1), version(2)], { limit: 200 })

    const outcome = syncItemVersions(
      item,
      [
        // Another device, or a buggy one, sending different content under a number already stored.
        { ...version(2), fingerprint: 'fp-2-elsewhere', ciphertext: 'ct-elsewhere', pinned: true },
        version(3),
      ],
      { limit: 200 },
    )
    // Reported, never resolved: the new number is written, the disagreeing one is left alone.
    expect(outcome.imported).toEqual([3])
    expect(outcome.conflicted).toEqual([2])
    expect(outcome.skipped).toEqual([])
    expect(outcome.pinned).toEqual([])
    expect(getItemVersion(item, 2)).toMatchObject({
      fingerprint: 'fp-2',
      ciphertext: 'ct-2',
      pinned: 0,
    })
    expect(countItemVersions(item)).toBe(3)
  })

  it('keeps the newest `limit` unpinned versions and destroys the rest, oldest first', () => {
    const item = ref('sync-count')
    const many = Array.from({ length: 60 }, (_, i) => version(i + 1))
    const outcome = syncItemVersions(item, many, { limit: MIN_VERSIONS_PER_ITEM })
    expect(outcome.limit).toBe(MIN_VERSIONS_PER_ITEM)
    // 60 sent, 10 kept: the newest ten survive, so versions 1 to 50 went.
    expect(outcome.dropped).toEqual(Array.from({ length: 50 }, (_, i) => i + 1))
    const kept = listItemVersions(item).map((row) => row.version)
    expect(kept).toEqual([60, 59, 58, 57, 56, 55, 54, 53, 52, 51])
  })

  it('refuses a count outside the range and applies the nearest edge', () => {
    const item = ref('sync-range')
    const outcome = syncItemVersions(item, [version(1)], { limit: 500 })
    expect(outcome.limit).toBe(MAX_VERSIONS_PER_ITEM)
    expect(outcome.limitRefusal).toBe('out-of-range')
  })

  it('never drops a pinned version for the count, and never pins past the pin limit', () => {
    const item = ref('sync-pins')
    const sent = Array.from({ length: 30 }, (_, i) =>
      version(i + 1, { pinned: i < PINNED_VERSIONS_LIMIT + 5 }),
    )
    const outcome = syncItemVersions(item, sent, { limit: MIN_VERSIONS_PER_ITEM })
    // The first ten pins landed; the five past the limit are stored unpinned and reported.
    expect(outcome.pinned).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(outcome.pinRefused).toEqual([11, 12, 13, 14, 15])
    const rows = listItemVersions(item)
    expect(rows.filter((row) => row.pinned === 1)).toHaveLength(PINNED_VERSIONS_LIMIT)
    // Every pin is still there although the count is ten: pins sit outside the count.
    for (let v = 1; v <= PINNED_VERSIONS_LIMIT; v += 1) {
      expect(rows.some((row) => row.version === v)).toBe(true)
    }
    expect(outcome.overLimit).toBe(true)
  })
})

describe('setVersionPin', () => {
  it('pins up to the limit, refuses the next with the number the sentence prints, and unpins', () => {
    const item = ref('pin-limit')
    syncItemVersions(
      item,
      Array.from({ length: PINNED_VERSIONS_LIMIT + 1 }, (_, i) => version(i + 1)),
      { limit: MAX_VERSIONS_PER_ITEM },
    )
    for (let v = 1; v <= PINNED_VERSIONS_LIMIT; v += 1) {
      expect(setVersionPin(item, v, true)).toMatchObject({ pinned: true, refusal: null })
    }
    const refused = setVersionPin(item, PINNED_VERSIONS_LIMIT + 1, true)
    expect(refused.pinned).toBe(false)
    expect(refused.refusal).toBe('pin-limit')
    expect(refused.key).toBe('vaultitems.history.pinLimit')
    expect(refused.params.max).toBe(PINNED_VERSIONS_LIMIT)
    expect(refused.pinnedCount).toBe(PINNED_VERSIONS_LIMIT)

    // Unpinning is always allowed: a pin limit that trapped a person would be worse than the count.
    expect(setVersionPin(item, 1, false)).toMatchObject({ pinned: false, refusal: null })
    expect(setVersionPin(item, PINNED_VERSIONS_LIMIT + 1, true).pinned).toBe(true)
  })

  it('answers `missing` for a version the item does not hold, not a limit', () => {
    const item = ref('pin-missing')
    syncItemVersions(item, [version(1)], { limit: MAX_VERSIONS_PER_ITEM })
    const answer = setVersionPin(item, 9, true)
    expect(answer.refusal).toBe('missing')
    expect(answer.key).toBe('vaultitems.history.unopenable')
  })
})

describe('the stored count', () => {
  it('answers the registry default, saying it defaulted, for a person who never chose', () => {
    const state = historyLimit('actor-never-chose')
    expect(state.limit).toBe(MAX_VERSIONS_PER_ITEM)
    expect(state.defaulted).toBe(true)
    expect(state.stored).toBe(false)
  })

  it('stores the clamped count and reports the range it left', () => {
    const state = setHistoryLimit('actor-chose-500', 500)
    expect(state.limit).toBe(MAX_VERSIONS_PER_ITEM)
    expect(state.refusal).toBe('out-of-range')
    expect(state.params).toEqual({ min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM })
    const read = historyLimit('actor-chose-500')
    expect(read.limit).toBe(MAX_VERSIONS_PER_ITEM)
    expect(read.stored).toBe(true)
    expect(read.refusal).toBeNull()
  })

  it('applies the stored count to the next sync', () => {
    setHistoryLimit(ACTOR, MIN_VERSIONS_PER_ITEM)
    const item = ref('limit-applied')
    const outcome = syncItemVersions(
      item,
      Array.from({ length: 15 }, (_, i) => version(i + 1)),
      {
        limit: historyLimit(ACTOR).limit,
      },
    )
    expect(outcome.count).toBe(MIN_VERSIONS_PER_ITEM)
  })
})

describe('reading history', () => {
  it('lists metadata newest first and keeps the sealed body for the on-demand fetch', () => {
    const item = ref('read-basic')
    syncItemVersions(item, [version(1), version(2)], { limit: 200 })
    const rows = listItemVersions(item)
    expect(rows.map((row) => row.version)).toEqual([2, 1])
    // What the list hands a surface: no ciphertext, no exact length beyond the stored size.
    const record = toVersionRecord(rows[0]!)
    expect(record).toMatchObject({ itemId: 'read-basic', version: 2, author: 'Ag Lok', bytes: 64 })
    expect(record).not.toHaveProperty('ciphertext')
    // What the on-demand fetch hands back: the row, ciphertext and wrapped key included.
    const body = getItemVersion(item, 1)
    expect(body).toMatchObject({ iv: 'iv-1', ciphertext: 'ct-1', wrappedKey: 'wk-1' })
    expect(getItemVersion(item, 9)).toBeNull()
  })

  it('reports the count, the pins and the count in force together', () => {
    const item = ref('read-summary')
    syncItemVersions(item, [version(1, { pinned: true }), version(2)], { limit: 200 })
    const summary = itemHistory(item, ACTOR)
    expect(summary.count).toBe(2)
    expect(summary.pinned).toBe(1)
    expect(summary.limit.limit).toBe(MIN_VERSIONS_PER_ITEM)
  })
})

describe('deleteItemHistory', () => {
  it('deletes every version of the item and answers how many went', () => {
    const item = ref('delete-me')
    syncItemVersions(item, [version(1), version(2), version(3)], { limit: 200 })
    expect(deleteItemHistory(item)).toBe(3)
    expect(countItemVersions(item)).toBe(0)
    expect(deleteItemHistory(item)).toBe(0)
  })

  it('leaves another item in the same vault alone', () => {
    const kept = ref('delete-neighbour')
    const gone = ref('delete-target')
    syncItemVersions(kept, [version(1)], { limit: 200 })
    syncItemVersions(gone, [version(1)], { limit: 200 })
    expect(deleteItemHistory(gone)).toBe(1)
    expect(countItemVersions(kept)).toBe(1)
  })
})

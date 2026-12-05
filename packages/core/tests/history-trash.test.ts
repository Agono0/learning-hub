import { describe, expect, it } from 'vitest'
import {
  MAX_CLOCK_SKEW_MS,
  PURGE_BATCH,
  TRASH_RETENTION_MS,
  cancelAfter,
  confirmEmpty,
  daysLeft,
  isExpired,
  pickerDestinations,
  planEmpty,
  planRestore,
  purgePass,
  reclaimableAttachments,
  resolveDeleteVsEdit,
  restoreBetween,
  restoreChain,
  restoreIndex,
  sortTrash,
  stampTombstone,
  type TrashEntry,
} from '../src/history-rules/trash'

const DAY = 24 * 60 * 60 * 1000

describe('retention (HIS-004)', () => {
  it('expires at exactly 30 days', () => {
    expect(isExpired(0, TRASH_RETENTION_MS - 1)).toBe(false)
    expect(isExpired(0, TRASH_RETENTION_MS)).toBe(true)
  })

  it('fails closed on a missing or corrupt timestamp', () => {
    expect(isExpired(null, 0)).toBe(true)
    expect(isExpired(Number.NaN, 0)).toBe(true)
    expect(daysLeft(null, 0)).toBe(0)
  })

  it('counts whole days left and never goes negative', () => {
    expect(daysLeft(0, 0)).toBe(30)
    expect(daysLeft(0, 29 * DAY + 1)).toBe(1)
    expect(daysLeft(0, 40 * DAY)).toBe(0)
  })

  it('sorts newest first with bad timestamps last', () => {
    const r = sortTrash([{ deletedAt: 5 }, { deletedAt: null }, { deletedAt: 9 }])
    expect(r.map((e) => e.deletedAt)).toEqual([9, 5, null])
  })

  it('purges expired entries and reports bytes, idempotently', () => {
    const entries: TrashEntry[] = [
      { id: 'old', type: 'page', deletedAt: 0, bytes: 100 },
      { id: 'new', type: 'page', deletedAt: 29 * DAY, bytes: 50 },
      { id: 'bad', type: 'card', deletedAt: null, bytes: 7 },
    ]
    const first = purgePass(entries, 31 * DAY)
    expect(first).toEqual({ purge: ['old', 'bad'], bytes: 107 })
    const remaining = entries.filter((e) => !first.purge.includes(e.id))
    expect(purgePass(remaining, 31 * DAY)).toEqual({ purge: [], bytes: 0 })
  })
})

describe('tombstones and clocks (HIS-002, HIS-043)', () => {
  it('trusts a clock within 5 minutes and substitutes the receive time beyond', () => {
    expect(stampTombstone(1_000, 1_000 + MAX_CLOCK_SKEW_MS)).toEqual({
      at: 1_000,
      substituted: false,
      skewMs: MAX_CLOCK_SKEW_MS,
    })
    const far = stampTombstone(1_000, 1_000 + MAX_CLOCK_SKEW_MS + 1)
    expect(far).toMatchObject({ at: 1_000 + MAX_CLOCK_SKEW_MS + 1, substituted: true })
    expect(stampTombstone(Number.NaN, 5)).toMatchObject({ at: 5, substituted: true })
  })

  it('restores with a newer edit', () => {
    expect(resolveDeleteVsEdit({ tombstoneAt: 10, editAt: 20 })).toEqual({
      outcome: 'restored-with-edit',
    })
  })

  it('keeps a newer tombstone and the discarded edit in the conflict log', () => {
    expect(resolveDeleteVsEdit({ tombstoneAt: 30, editAt: 20 })).toEqual({
      outcome: 'stays-deleted',
      keepEditInConflictLog: true,
    })
    expect(resolveDeleteVsEdit({ tombstoneAt: 30, editAt: null })).toEqual({
      outcome: 'stays-deleted',
      keepEditInConflictLog: false,
    })
  })

  it('treats the later of tombstone and restore marker as intent', () => {
    expect(resolveDeleteVsEdit({ tombstoneAt: 10, restoredAt: 20, editAt: null })).toEqual({
      outcome: 'restored',
    })
    // A second delete after the restore wins over an older edit.
    expect(resolveDeleteVsEdit({ tombstoneAt: 30, restoredAt: 20, editAt: 25 })).toEqual({
      outcome: 'stays-deleted',
      keepEditInConflictLog: true,
    })
  })
})

describe('restore (HIS-003, HIS-013)', () => {
  it('restores directly when the parent is live', () => {
    expect(planRestore('block', 'live')).toEqual({ mode: 'direct' })
  })

  it('offers chain or destination when the parent is in the trash', () => {
    expect(planRestore('page', 'in-trash')).toEqual({
      mode: 'choose',
      actions: ['restore-chain', 'restore-to-destination'],
    })
  })

  it('names a fallback for each kind when the parent was purged', () => {
    expect(planRestore('page', 'purged')).toEqual({
      mode: 'fallback',
      destination: 'workspace-root',
      announced: true,
    })
    expect(planRestore('block', 'purged')).toMatchObject({ destination: 'restored-blocks-page' })
    expect(planRestore('row', 'purged')).toMatchObject({ destination: 'own-table' })
    expect(planRestore('card', 'purged')).toMatchObject({ destination: 'unsorted' })
  })

  it('restores ancestors in order and reports the count', () => {
    expect(restoreChain(['root', 'mid', 'leaf'])).toEqual({
      order: ['root', 'mid', 'leaf'],
      count: 3,
    })
  })

  it('leaves out destinations that cannot be written to', () => {
    expect(
      pickerDestinations([
        { id: 'a', canWrite: true },
        { id: 'b', canWrite: false },
      ]),
    ).toEqual([{ id: 'a', canWrite: true }])
  })

  it('restores an index, clamped, or goes to the end with the reason', () => {
    expect(restoreIndex(2, 5, true)).toEqual({ kind: 'index', index: 2, note: null })
    expect(restoreIndex(9, 5, true)).toEqual({ kind: 'index', index: 5, note: null })
    expect(restoreIndex(2, 5, false)).toEqual({
      kind: 'end',
      note: 'added-at-the-end',
      reason: 'parent-missing',
    })
    expect(restoreIndex(null, 5, true)).toEqual({
      kind: 'end',
      note: 'added-at-the-end',
      reason: 'position-unknown',
    })
    expect(restoreIndex(-1, 5, true)).toMatchObject({ kind: 'end' })
  })

  it('computes a fraction between the current neighbors', () => {
    expect(restoreBetween(1, 3)).toBe(2)
    expect(restoreBetween(null, 3)).toBe(2)
    expect(restoreBetween(4, null)).toBe(5)
    expect(restoreBetween(null, null)).toBe(1)
  })
})

describe('emptying the trash (HIS-005)', () => {
  const entries: TrashEntry[] = Array.from({ length: 250 }, (_, i) => ({
    id: `e${i}`,
    type: i % 2 ? 'page' : 'card',
    deletedAt: 0,
    bytes: 10,
    attachmentIds: i < 2 ? ['a1'] : i === 2 ? ['a2'] : undefined,
  }))

  it('plans batches of 100 with counts per type and total bytes', () => {
    const p = planEmpty(entries)
    expect(p.batches.map((b) => b.length)).toEqual([PURGE_BATCH, PURGE_BATCH, 50])
    expect(p.perType).toEqual({ card: 125, page: 125 })
    expect(p).toMatchObject({ confirmCount: 250, totalBytes: 2500, undoable: false })
  })

  it('needs the typed count, not a fixed word', () => {
    expect(confirmEmpty('250', 250)).toBe(true)
    expect(confirmEmpty(' 250 ', 250)).toBe(true)
    expect(confirmEmpty('DELETE', 250)).toBe(false)
    expect(confirmEmpty('25', 250)).toBe(false)
  })

  it('keeps purged batches when cancelled between batches', () => {
    const p = planEmpty(entries)
    const r = cancelAfter(p.batches, 1)
    expect(r.purged).toHaveLength(100)
    expect(r.remaining).toHaveLength(150)
  })

  it('reclaims only attachments with no live reference', () => {
    expect(reclaimableAttachments(entries, new Map([['a1', 1]]))).toEqual(['a2'])
    expect(reclaimableAttachments(entries, new Map())).toEqual(['a1', 'a2'])
  })
})

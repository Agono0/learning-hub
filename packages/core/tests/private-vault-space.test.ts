import { describe, expect, it } from 'vitest'
import {
  FLOOR_COUNTED_STORES,
  FLOOR_IS_PROPOSAL,
  SPACE_LIMITS,
  VAULT_STORAGE_FLOOR_BYTES,
  mayAutoDelete,
  needsSpaceState,
  spaceForWrite,
  spaceResolvesForSecurity,
  staleReadingHandled,
  suggestsDeletingOtherApps,
} from '../src/private-vault/storage-floor'
import {
  failedSaveIsQueued,
  retryWhenSpaceReturns,
  saveFailure,
  saveFailureLogFields,
} from '../src/private-vault/save'
import {
  MAKE_ROOM_ORDER,
  afterDropBody,
  dropRespectsPinsAndHolds,
  makeRoomPlan,
  offersItemDeletion,
  reportFreed,
} from '../src/private-vault/make-room'
import {
  START_CHECK_BUDGET_MS,
  discardedNotice,
  freeSpaceAccountingSeparate,
  startCheck,
  startCheckDecryptsBodies,
  startCheckRunsEveryStart,
} from '../src/private-vault/store'
import {
  USAGE_CATEGORIES,
  USAGE_GAP_TOLERANCE,
  USAGE_REFRESH,
  accountView,
  deletesAnotherAccount,
  gapIsDefect,
  gapWithinTolerance,
  largestItems,
  sharedSpaceLine,
  showsBodies,
  showsSnippets,
  switchShowsNeedsSpace,
  usageView,
} from '../src/private-vault/usage-view'
import {
  SPACE_REDUCTION_ORDER,
  floorCountsStoreAndQueue,
  limitsPanel,
  queueAddBlockedBySpace,
  queueIsReduced,
  queueNoticeDue,
  recoveryViewAvailable,
  trimsQueuedWrite,
} from '../src/private-vault/write-queue'

const MB = 1024 * 1024

describe('the free space floor (ENC-410)', () => {
  it('states a 64 MB floor as a proposal', () => {
    expect(VAULT_STORAGE_FLOOR_BYTES).toBe(64 * MB)
    expect(FLOOR_IS_PROPOSAL).toBe(true)
  })

  it('refuses a write that would break the floor, before it starts', () => {
    expect(spaceForWrite({ freeBytes: 200 * MB, writeBytes: 10 * MB })).toEqual({
      ok: true,
      value: true,
    })
    expect(spaceForWrite({ freeBytes: 70 * MB, writeBytes: 10 * MB })).toEqual({
      ok: false,
      denial: 'below_floor',
    })
    expect(spaceForWrite({ freeBytes: 64 * MB + 1, writeBytes: 1 })).toEqual({
      ok: true,
      value: true,
    })
    expect(spaceForWrite({ freeBytes: 64 * MB, writeBytes: 1 })).toEqual({
      ok: false,
      denial: 'below_floor',
    })
  })

  it('counts the store, the queue and the history together', () => {
    expect([...FLOOR_COUNTED_STORES]).toEqual(['encrypted-store', 'write-queue', 'version-history'])
  })

  it('names the megabytes needed when the device is below the floor', () => {
    expect(needsSpaceState(200 * MB)).toBeNull()
    expect(needsSpaceState(60 * MB)).toEqual({
      template: 'vault.space.needs-space',
      megabytesNeeded: 4,
    })
  })

  it('never deletes anything automatically', () => {
    expect(mayAutoDelete()).toBe(false)
  })

  it('handles a stale free space report as a real case', () => {
    expect(staleReadingHandled()).toBe(true)
  })

  it('states the seven limits, and security wins', () => {
    expect(SPACE_LIMITS).toHaveLength(7)
    expect(SPACE_LIMITS).toContain('unsaved-text-lives-on-screen')
    expect(SPACE_LIMITS).toContain('security-wins')
    expect(suggestsDeletingOtherApps()).toBe(false)
    expect(spaceResolvesForSecurity()).toBe('security')
  })
})

describe('a save that fails for space (ENC-411)', () => {
  it('shows the needed number and keeps the text in the editor', () => {
    const failure = saveFailure({ attemptedBytes: 10 * MB, freeBytes: 4 * MB })
    expect(failure).toEqual({
      template: 'vault.save.no-space',
      megabytesNeeded: 6,
      textKeptInEditor: true,
      unsavedMarker: true,
      memoryOnly: true,
      copyAction: 'copy-all',
      queued: false,
      previousVersionIntact: true,
      logFields: ['attemptedBytes', 'freeBytes'],
    })
  })

  it('says the text is in memory only, and offers one copy action', () => {
    const failure = saveFailure({ attemptedBytes: MB, freeBytes: 0 })
    expect(failure.memoryOnly).toBe(true)
    expect(failure.copyAction).toBe('copy-all')
  })

  it('retries when free space returns, and never queues a failed space save', () => {
    expect(retryWhenSpaceReturns(70 * MB, 64 * MB)).toBe(true)
    expect(retryWhenSpaceReturns(60 * MB, 64 * MB)).toBe(false)
    expect(failedSaveIsQueued()).toBe(false)
  })

  it('logs sizes only', () => {
    expect(saveFailureLogFields()).toEqual(['attemptedBytes', 'freeBytes'])
  })
})

describe('making room without losing data (ENC-412)', () => {
  it('offers the four options in that order', () => {
    expect([...MAKE_ROOM_ORDER]).toEqual([
      'clear-decrypted-cache',
      'drop-old-versions',
      'drop-bodies-unopened-90-days',
      'metadata-only-copy',
    ])
  })

  it('estimates each chosen option and applies nothing until confirmed', () => {
    const estimates = [
      { option: 'clear-decrypted-cache' as const, freesBytes: 30 * MB, template: 'a' },
      { option: 'drop-old-versions' as const, freesBytes: 20 * MB, template: 'b' },
      { option: 'metadata-only-copy' as const, freesBytes: 100 * MB, template: 'c' },
    ]
    const plan = makeRoomPlan(estimates, ['metadata-only-copy', 'clear-decrypted-cache'])
    expect(plan.steps.map((s) => s.option)).toEqual(['clear-decrypted-cache', 'metadata-only-copy'])
    expect(plan.estimatedFreesBytes).toBe(130 * MB)
    expect(plan.requiresConfirmation).toBe(true)
  })

  it('keeps a dropped body listed and marked remote only', () => {
    expect(afterDropBody()).toEqual({ itemListed: true, markedRemoteOnly: true })
  })

  it('respects pins and holds and never offers to delete an item', () => {
    expect(dropRespectsPinsAndHolds(3)).toEqual({ droppable: false, count: 3 })
    expect(offersItemDeletion()).toBe(false)
  })

  it('reports the space actually freed', () => {
    expect(reportFreed('drop-old-versions', 12 * MB)).toEqual({
      template: 'vault.space.freed',
      option: 'drop-old-versions',
      freedBytes: 12 * MB,
    })
  })
})

describe('the encrypted store when it cannot grow (ENC-414)', () => {
  it('replays a good journal and keeps the previous state', () => {
    expect(startCheck(true, 4)).toEqual({
      outcome: 'replayed',
      discardedRecords: 0,
      logEntry: null,
      fallback: 'previous-version',
    })
  })

  it('discards a broken journal, counts it and logs it', () => {
    expect(startCheck(false, 7)).toEqual({
      outcome: 'discarded',
      discardedRecords: 7,
      logEntry: 'vault.store.journal-discarded',
      fallback: 'previous-version',
    })
  })

  it('shows the discarded count only when something went', () => {
    expect(discardedNotice(2)).toEqual({ template: 'vault.store.discarded', count: 2 })
    expect(discardedNotice(0)).toBeNull()
  })

  it('keeps its own accounting and runs a cheap header-only check at every start', () => {
    expect(freeSpaceAccountingSeparate()).toBe(true)
    expect(startCheckRunsEveryStart()).toBe(true)
    expect(startCheckDecryptsBodies()).toBe(false)
    expect(START_CHECK_BUDGET_MS).toBe(300)
  })
})

describe('explaining the space to the person (ENC-416)', () => {
  const sizes = {
    'current-content': 100 * MB,
    'version-history': 40 * MB,
    'write-queue': 5 * MB,
    'search-index': 10 * MB,
    'decrypted-cache': 20 * MB,
  }

  it('shows the five categories with a size and a cost line each', () => {
    const rows = usageView(sizes)
    expect(rows).toHaveLength(5)
    expect(rows.map((r) => r.category)).toEqual([...USAGE_CATEGORIES])
    expect(rows[1]).toEqual({
      category: 'version-history',
      bytes: 40 * MB,
      costTemplate: 'vault.space.cost.version-history',
    })
  })

  it('lists the largest five by stored size, by title', () => {
    const items = Array.from({ length: 7 }, (_, i) => ({ title: `item ${i}`, bytes: i * MB }))
    const largest = largestItems(items)
    expect(largest).toHaveLength(5)
    expect(largest[0]!.title).toBe('item 6')
    expect(largestItems(items, 2).map((i) => i.title)).toEqual(['item 6', 'item 5'])
  })

  it('never shows bodies, snippets or label counts', () => {
    expect(showsBodies()).toBe(false)
    expect(showsSnippets()).toBe(false)
  })

  it('refreshes on open and on demand', () => {
    expect(USAGE_REFRESH).toBe('on-open-and-on-demand')
  })

  it('holds the total to within five percent of the platform report', () => {
    expect(USAGE_GAP_TOLERANCE).toBe(0.05)
    expect(gapWithinTolerance(100 * MB, 100 * MB)).toBe(true)
    expect(gapWithinTolerance(104 * MB, 100 * MB)).toBe(true)
    expect(gapWithinTolerance(106 * MB, 100 * MB)).toBe(false)
    expect(gapIsDefect(106 * MB, 100 * MB)).toBe(true)
    expect(gapWithinTolerance(0, 0)).toBe(true)
  })
})

describe('space on a device with several accounts (ENC-418)', () => {
  const sizes = {
    'current-content': 1,
    'version-history': 2,
    'write-queue': 3,
    'search-index': 4,
    'decrypted-cache': 5,
  }

  it('shows one account only, never another account sizes', () => {
    expect(accountView('a', sizes, 'a')).toHaveLength(5)
    expect(accountView('a', sizes, 'b')).toBeNull()
  })

  it('shows the switched account its own number, and says the space is shared once', () => {
    expect(switchShowsNeedsSpace(12)).toEqual({
      template: 'vault.space.needs-space',
      megabytesNeeded: 12,
    })
    expect(sharedSpaceLine()).toEqual({ template: 'vault.space.shared', once: true })
  })

  it('never deletes another account data', () => {
    expect(deletesAnotherAccount()).toBe(false)
  })
})

describe('space and the write queue (ENC-417)', () => {
  it('reduces the cache then the history, and never the queue', () => {
    expect([...SPACE_REDUCTION_ORDER]).toEqual(['decrypted-cache', 'version-history'])
    expect(queueIsReduced()).toBe(false)
  })

  it('counts the store and the queue together against the floor', () => {
    expect(floorCountsStoreAndQueue(10 * MB, 5 * MB)).toBe(15 * MB)
    expect(floorCountsStoreAndQueue(-1, 5)).toBe(5)
  })

  it('reports a space blocked add as an unsent write', () => {
    expect(queueAddBlockedBySpace()).toEqual({
      kind: 'unsent-write',
      reason: 'space',
      template: 'vault.queue.space-blocked',
    })
  })

  it('keeps the recovery view open and shows both limits together', () => {
    expect(recoveryViewAvailable(true)).toBe(true)
    expect(limitsPanel(64 * MB, 8 * MB)).toEqual({ floorBytes: 64 * MB, queueCapBytes: 8 * MB })
  })

  it('never trims a queued write and reports the competition once per session', () => {
    expect(trimsQueuedWrite()).toBe(false)
    expect(queueNoticeDue(false)).toBe(true)
    expect(queueNoticeDue(true)).toBe(false)
  })
})

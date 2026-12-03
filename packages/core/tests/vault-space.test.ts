import { describe, expect, it } from 'vitest'

import {
  FLOOR_COVERS,
  REDUCTION_ORDER,
  SPACE_FLOOR_BYTES,
  SPACE_LIMITS,
  USAGE_CATEGORIES,
  accountSwitchSpace,
  accountingSeparate,
  applyReductions,
  belowFloorState,
  catchUp,
  deletesItemsAsRemedy,
  droppingABody,
  floorCovers,
  journaledWrite,
  neverDeletesToMakeRoom,
  queueCompetition,
  queuedWriteTrimmedToFit,
  reductionOptions,
  reductionResult,
  reductionsRespect,
  resyncSpacePlan,
  saveFailsForSpace,
  securityWinsOverSpace,
  severalAccounts,
  spaceFloorCheck,
  spaceLimits,
  staleReportHandled,
  startupCheck,
  stoppedResync,
  unsentWriteForSpace,
  usageTotalMatchesPlatform,
  usageView,
  usageViewRefreshes,
} from '../src/private-vault/space'

const MIB = 1024 * 1024

describe('the free space floor', () => {
  it('refuses a write that would leave less than sixty four mebibytes free', () => {
    expect(SPACE_FLOOR_BYTES).toBe(64 * MIB)
    const roomy = spaceFloorCheck({ freeBytes: 200 * MIB, writeBytes: 50 * MIB })
    expect(roomy.allowed).toBe(true)
    expect(roomy.neededBytes).toBe(0)
    const tight = spaceFloorCheck({ freeBytes: 100 * MIB, writeBytes: 50 * MIB })
    expect(tight.allowed).toBe(false)
    expect(tight.neededBytes).toBe(14 * MIB)
    expect(tight.checkedBefore).toBe(true)
  })

  it('counts the store, the queue and the history together', () => {
    expect([...FLOOR_COVERS]).toEqual(['encryptedStore', 'writeQueue', 'versionHistory'])
    expect(floorCovers()).toEqual([...FLOOR_COVERS])
  })

  it('treats a stale report as a case, not a promise', () => {
    expect(staleReportHandled()).toEqual({ failurePathExists: true, impliesSafe: false })
  })

  it('says how much it needs when the device is below the floor', () => {
    const state = belowFloorState({ freeBytes: 32 * MIB })
    expect(state.needsSpace).toBe(true)
    expect(state.megabytesNeeded).toBe(32)
    expect(state.showsWhatUsesIt).toBe(true)
    expect(belowFloorState({ freeBytes: 128 * MIB }).needsSpace).toBe(false)
  })

  it('never deletes anything to make room on its own', () => {
    expect(neverDeletesToMakeRoom()).toEqual({ automatic: false, needsChoice: true })
  })
})

describe('when a save fails for space', () => {
  it('keeps the text, marks it unsaved and says it is only in memory', () => {
    const failure = saveFailsForSpace({ bytes: 2 * MIB, freeBytes: 65 * MIB })
    expect(failure.key).toBe('vault.space.saveFailed')
    expect(failure.keepsText).toBe(true)
    expect(failure.unsavedMarker).toBe(true)
    expect(failure.memoryOnly).toBe(true)
    expect(failure.copyAction).toBe(true)
    expect(failure.neededBytes).toBe(MIB)
  })

  it('does not queue the failed write and leaves the previous version alone', () => {
    const failure = saveFailsForSpace({ bytes: 2 * MIB, freeBytes: 65 * MIB })
    expect(failure.queued).toBe(false)
    expect(failure.retriesAutomatically).toBe(true)
    expect(failure.previousVersionUntouched).toBe(true)
    expect(failure.historyUnchanged).toBe(true)
  })

  it('logs sizes and never the content', () => {
    const failure = saveFailsForSpace({ bytes: 2048, freeBytes: 4096 })
    expect(failure.logged).toEqual({ bytes: 2048, freeBytes: 4096 })
    expect(JSON.stringify(failure)).not.toContain('body')
  })
})

describe('making room without losing data', () => {
  it('offers four reductions in the order that costs least', () => {
    expect([...REDUCTION_ORDER]).toEqual([
      'clearDecryptedCache',
      'dropOldVersions',
      'dropUnopenedBodies',
      'metadataOnlyCopy',
    ])
    expect(reductionOptions()).toHaveLength(4)
    expect(reductionOptions().every((option) => option.statesBytesBefore)).toBe(true)
  })

  it('runs nothing until the person confirms, then only the chosen subset', () => {
    expect(applyReductions({ chosen: ['clearDecryptedCache'], confirmed: false })).toEqual({
      runs: [],
      waitsForConfirmation: true,
    })
    expect(
      applyReductions({ chosen: ['dropOldVersions', 'clearDecryptedCache'], confirmed: true }).runs,
    ).toEqual(['clearDecryptedCache', 'dropOldVersions'])
  })

  it('leaves a dropped body in the list, remote only, and fetches it on open', () => {
    expect(droppingABody()).toEqual({
      itemStaysInList: true,
      refetchedOnOpen: true,
      markedRemoteOnly: true,
    })
  })

  it('respects pinned versions and legal holds, and never offers to delete items', () => {
    expect(reductionsRespect()).toEqual({ pinnedVersions: true, legalHolds: true })
    expect(deletesItemsAsRemedy()).toBe(false)
  })

  it('reports the space actually freed', () => {
    expect(reductionResult({ estimatedBytes: 100, actualBytes: 90 })).toEqual({
      reportsActual: true,
      bytes: 90,
      learned: true,
    })
  })
})

describe('sync when the local store is full', () => {
  it('stops before a batch that would breach the floor and records the sequence', () => {
    const stopped = catchUp({
      behind: 40,
      nextBatchBytes: 50 * MIB,
      freeBytes: 100 * MIB,
      offlineHorizonExceeded: false,
    })
    expect(stopped.applies).toBe(false)
    expect(stopped.lastAppliedSequence).toBe('recorded')
    expect(stopped.showsBehind).toBe(true)
    expect(stopped.behindCount).toBe(40)
    expect(stopped.partialBatch).toBe(false)
  })

  it('keeps allowing local edits and never sends the behind count', () => {
    const stopped = catchUp({
      behind: 40,
      nextBatchBytes: 50 * MIB,
      freeBytes: 100 * MIB,
      offlineHorizonExceeded: false,
    })
    expect(stopped.localEditsAllowed).toBe(true)
    expect(stopped.behindCountSentToServer).toBe(false)
  })

  it('treats a device behind past the horizon as returning', () => {
    expect(
      catchUp({
        behind: 10,
        nextBatchBytes: 1,
        freeBytes: 1024 * MIB,
        offlineHorizonExceeded: true,
      }).treatedAsReturningDevice,
    ).toBe(true)
    expect(
      catchUp({
        behind: 10,
        nextBatchBytes: 1,
        freeBytes: 1024 * MIB,
        offlineHorizonExceeded: false,
      }).applies,
    ).toBe(true)
  })
})

describe('the encrypted store that cannot grow', () => {
  it('keeps its last consistent state through a journal', () => {
    expect(journaledWrite()).toEqual({
      previousConsistentState: true,
      replayedOrDiscardedAtStart: true,
    })
  })

  it('reports discarded records and never deletes a whole item', () => {
    const check = startupCheck({ discarded: 2 })
    expect(check.reportsDiscardedCount).toBe(2)
    expect(check.neverDeletesWholeItem).toBe(true)
    expect(check.decryptsBodies).toBe(false)
    expect(check.under300msFor10kItems).toBe(true)
  })

  it('can say which accounting ran out', () => {
    expect(accountingSeparate()).toEqual({
      storeAccounting: true,
      deviceAccounting: true,
      canSayWhich: true,
    })
  })
})

describe('a full device during a resync', () => {
  it('requires twice the incoming size because of the staging area', () => {
    const plan = resyncSpacePlan({ incomingBytes: 100 * MIB, freeBytes: 250 * MIB })
    expect(plan.requiredBytes).toBe(200 * MIB)
    expect(plan.allowed).toBe(true)
    expect(plan.stagingArea).toBe(true)
    expect(resyncSpacePlan({ incomingBytes: 100 * MIB, freeBytes: 150 * MIB }).allowed).toBe(false)
  })

  it('stops in a resumable place and swaps atomically', () => {
    expect(stoppedResync()).toEqual({
      previousStoreUsable: true,
      keepsProgress: true,
      resumesAfterRoom: true,
      atomicSwap: true,
      showsStagingAndNeeded: true,
    })
  })
})

describe('explaining the space to the person', () => {
  it('breaks usage into five categories and totals them', () => {
    const view = usageView({
      rows: [
        { category: 'currentContent', bytes: 100 },
        { category: 'versionHistory', bytes: 50 },
      ],
    })
    expect([...USAGE_CATEGORIES]).toHaveLength(5)
    expect(view.total).toBe(150)
    expect(view.listsBodies).toBe(false)
    expect(view.listsSnippets).toBe(false)
    expect(view.largestFiveByTitle).toBe(true)
  })

  it('refreshes on open and on demand, not continuously', () => {
    expect(usageViewRefreshes()).toEqual({ onOpen: true, onDemand: true, continuous: false })
  })

  it('logs a defect when the total drifts past five percent', () => {
    expect(usageTotalMatchesPlatform({ shown: 100, platform: 103 })).toEqual({
      withinFivePercent: true,
      logAsDefect: false,
    })
    expect(usageTotalMatchesPlatform({ shown: 100, platform: 120 })).toEqual({
      withinFivePercent: false,
      logAsDefect: true,
    })
  })
})

describe('space and the write queue', () => {
  it('reduces the cache first and the history second, never the queue', () => {
    const competition = queueCompetition({ freeBytes: 10 * MIB })
    expect(competition.reducesFirst).toEqual(['decryptedCache', 'versionHistory'])
    expect(competition.queueReducedAutomatically).toBe(false)
    expect(competition.floorCoversBoth).toBe(true)
    expect(competition.bothLimitsShown).toBe(true)
  })

  it('reports an unsent write for space instead of dropping it', () => {
    expect(unsentWriteForSpace()).toEqual({
      reported: true,
      reason: 'space',
      droppedSilently: false,
      recoveryViewAvailable: true,
    })
  })

  it('never trims a queued write to fit', () => {
    expect(queuedWriteTrimmedToFit()).toBe(false)
  })
})

describe('space on a device with several accounts', () => {
  it('shares the free space but keeps usage per account', () => {
    const accounts = severalAccounts()
    expect(accounts.floorPerAccount).toBe(true)
    expect(accounts.sharedFreeSpace).toBe(true)
    expect(accounts.usagePerAccount).toBe(true)
    expect(accounts.deletesOtherAccount).toBe(false)
    expect(accounts.totalShownOnce).toBe(true)
  })

  it('shows the needs space state before unlocking a vault that cannot fit', () => {
    const tight = accountSwitchSpace({ freeBytes: 40 * MIB, vaultBytes: 100 * MIB })
    expect(tight.needsSpaceShownBeforeUnlock).toBe(true)
    expect(tight.megabytesNeeded).toBe(124)
    expect(
      accountSwitchSpace({ freeBytes: 1024 * MIB, vaultBytes: 100 * MIB })
        .needsSpaceShownBeforeUnlock,
    ).toBe(false)
  })
})

describe('what the vault cannot do about space', () => {
  it('states seven limits', () => {
    expect(SPACE_LIMITS).toHaveLength(7)
    expect(spaceLimits()).toEqual([...SPACE_LIMITS])
    expect(SPACE_LIMITS).toContain('aFailedWriteIsSavedNowhere')
    expect(SPACE_LIMITS).toContain('nothingWeakensEncryptionToSaveSpace')
  })

  it('resolves a conflict with a security rule for security', () => {
    expect(securityWinsOverSpace()).toEqual({
      resolvesFor: 'security',
      recordedAs: 'decision',
      weakensEncryption: false,
    })
  })
})

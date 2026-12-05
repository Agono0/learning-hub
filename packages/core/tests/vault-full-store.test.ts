import { describe, expect, it } from 'vitest'
import {
  FULL_STORE_LIMITS,
  LOCAL_QUEUE_CAP_BYTES,
  RESERVE_BYTES,
  chunkedUploadOutOfRoom,
  conflictsGroup,
  deviceThatCannotSync,
  fullStoreLimits,
  holdOnAFullStore,
  moveIntoAFullStore,
  reserve,
  roomNeeded,
  storageView,
  writeIntoAFullStore,
} from '../src/private-vault'

describe('full store limits', () => {
  it('states the six things a full store cannot promise', () => {
    expect(fullStoreLimits()).toEqual(FULL_STORE_LIMITS)
    expect(FULL_STORE_LIMITS.length).toBe(6)
    expect(RESERVE_BYTES).toBe(65536)
  })
})

describe('writeIntoAFullStore', () => {
  it('refuses before any chunk and keeps the previous version', () => {
    const refused = writeIntoAFullStore({ storeReportsNoRoom: true })
    expect(refused.refusedBeforeAnyChunk).toBe(true)
    expect(refused.previousVersionStaysReadable).toBe(true)
    expect(refused.marksTheItemBroken).toBe(false)
    expect(refused.compressesOtherItemsToMakeRoom).toBe(false)
    expect(refused.removesItsOwnChunksOnAPartialFailure).toBe(true)
  })

  it('writes when the store reports room', () => {
    expect(writeIntoAFullStore({ storeReportsNoRoom: false }).refusedBeforeAnyChunk).toBe(false)
  })
})

describe('roomNeeded', () => {
  it('pre-checks from the store report and includes chunk overhead', () => {
    const checked = roomNeeded({ storeReportsLimit: true, writeBytes: 5000, usedBytes: 900000 })
    expect(checked.preChecked).toBe(true)
    expect(checked.needs).toBe(5000)
    expect(checked.includesTheChunkOverhead).toBe(true)
    expect(checked.checksOncePerWrite).toBe(true)
    expect(checked.useCanBeStaleByMinutes).toBe(true)
  })

  it('skips the pre-check when the store reports no limit', () => {
    expect(roomNeeded({ storeReportsLimit: false, writeBytes: 1, usedBytes: 1 }).preChecked).toBe(
      false,
    )
  })
})

describe('chunkedUploadOutOfRoom', () => {
  it('stops at the failed chunk and never writes the manifest', () => {
    const stopped = chunkedUploadOutOfRoom({ failedChunkIndex: 6 })
    expect(stopped.stopsAtTheFailedChunk).toBe(true)
    expect(stopped.writesTheManifest).toBe(false)
    expect(stopped.namesTheChunkIndex).toBe(6)
    expect(stopped.keepsTheConfirmedIndexForARetry).toBe(true)
    expect(stopped.resumesWithinHours).toBe(24)
  })
})

describe('storageView', () => {
  it('shows three groups and no item names', () => {
    const view = storageView({ hasItems: true })
    expect(view.groups).toEqual(['items', 'versions', 'conflicts'])
    expect(view.listsItemNames).toBe(false)
    expect(view.offersOldVersionCleanup).toBe(true)
    expect(view.cleanupNeedsAConfirmation).toBe(true)
    expect(view.keepsCurrentVersionsAndBranches).toBe(true)
    expect(view.cannotShowAnotherTenantsUse).toBe(true)
  })

  it('offers no cleanup on an empty vault', () => {
    expect(storageView({ hasItems: false }).offersOldVersionCleanup).toBe(false)
  })
})

describe('conflictsGroup', () => {
  it('frees space only when a branch is removed and never removes one itself', () => {
    expect(conflictsGroup({ branchRemoved: true }).freesSpaceOnlyWhenTheBranchIsRemoved).toBe(true)
    expect(conflictsGroup({ branchRemoved: false }).freesSpaceOnlyWhenTheBranchIsRemoved).toBe(
      false,
    )
    const group = conflictsGroup({ branchRemoved: false })
    expect(group.removesBranchesOnItsOwn).toBe(false)
    expect(group.versionCleanupTouchesBranches).toBe(false)
    expect(group.offersTheConflictList).toBe(true)
    expect(group.showsBranchSpace).toBe(true)
  })
})

describe('reserve', () => {
  it('refuses a write that would leave less than the reserve', () => {
    expect(reserve({ writeBytes: 1000, freeBytes: RESERVE_BYTES + 999 }).refused).toBe(true)
    expect(reserve({ writeBytes: 1000, freeBytes: RESERVE_BYTES + 1000 }).refused).toBe(false)
    const refused = reserve({ writeBytes: 1000, freeBytes: 0 })
    expect(refused.reason).toBe('reserve')
    expect(refused.reserveBytes).toBe(RESERVE_BYTES)
    expect(refused.statedInTheHelp).toBe(true)
    expect(refused.appliesPerStore).toBe(true)
    expect(refused.anotherTenantCanConsumeIt).toBe(true)
  })
})

describe('deviceThatCannotSync', () => {
  it('keeps local reads and accepts local writes up to the cap', () => {
    const waiting = deviceThatCannotSync({ localQueueBytes: 1024 })
    expect(waiting.localReadsWork).toBe(true)
    expect(waiting.acceptsLocalWritesUpToTheCap).toBe(true)
    expect(waiting.marksTheItemAsWaiting).toBe(true)
    expect(waiting.queueCapBytes).toBe(LOCAL_QUEUE_CAP_BYTES)
    expect(waiting.losesQueuedChangesIfTheLocalVaultIsLost).toBe(true)
  })

  it('refuses a local write past the cap', () => {
    expect(
      deviceThatCannotSync({ localQueueBytes: LOCAL_QUEUE_CAP_BYTES }).acceptsLocalWritesUpToTheCap,
    ).toBe(false)
  })
})

describe('holdOnAFullStore', () => {
  it('keeps a held item through a cleanup and lists sizes not names', () => {
    const held = holdOnAFullStore({ holdReleased: false })
    expect(held.heldItemSurvivesCleanup).toBe(true)
    expect(held.listsNames).toBe(false)
    expect(held.removesAHeldItemToFreeRoom).toBe(false)
    expect(held.recordsASkippedCleanup).toBe(true)
    expect(held.releaseIsTheOnlyRemedy).toBe(true)
    expect(held.namesHeldItemsWithSizes).toBe(true)
  })

  it('lets a release free the item for the next cleanup', () => {
    expect(holdOnAFullStore({ holdReleased: true }).heldItemSurvivesCleanup).toBe(false)
  })
})

describe('moveIntoAFullStore', () => {
  it('needs room for two copies plus the reserve', () => {
    const move = moveIntoAFullStore({ freeBytes: 0, sourceBytes: 1000 })
    expect(move.needsTwoCopiesPlusReserve).toBe(true)
    expect(move.totalNeeded).toBe(2000 + RESERVE_BYTES)
    expect(move.failedMoveLeavesTheSourceReadable).toBe(true)
    expect(move.removesThePartialDestination).toBe(true)
  })

  it('admits a half full store cannot complete a move', () => {
    expect(
      moveIntoAFullStore({ freeBytes: 1000, sourceBytes: 1000 }).halfFullStoreCanComplete,
    ).toBe(false)
    expect(
      moveIntoAFullStore({ freeBytes: 2000 + RESERVE_BYTES, sourceBytes: 1000 })
        .halfFullStoreCanComplete,
    ).toBe(true)
  })
})

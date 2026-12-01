import { describe, expect, it } from 'vitest'

import {
  FULL_STORE_LIMITS,
  STORE_RESERVE_BYTES,
  chunkedUploadFull,
  conflictBranchRemoved,
  conflictSpace,
  failedMove,
  failedWrite,
  fullStoreLimits,
  heldItems,
  localWhileStoreFull,
  messageScope,
  moveSpacePlan,
  reencryptsOtherItems,
  releaseAllowsCleanup,
  removeOldVersions,
  reserveCheck,
  reserveIsStated,
  securityWinsOverSpaceHere,
  storageView,
  storeFullLine,
  storePreCheck,
  syncAfterSpaceFreed,
  writeNeeds,
} from '../src/private-vault/full-store'

const MIB = 1024 * 1024

describe('a full store fails the write and keeps the old item', () => {
  it('fails whole, removes its own chunks and leaves the previous version readable', () => {
    expect(failedWrite({ chunksStored: 3 })).toEqual({
      removesOwnChunks: 3,
      previousVersionReadable: true,
      itemMarkedBroken: false,
      stateUnchanged: true,
    })
  })

  it('never re-encrypts other items to make room', () => {
    expect(reencryptsOtherItems()).toBe(false)
  })

  it('says only what the store reported, in a size a person can read', () => {
    expect(messageScope()).toEqual({ saysWhatStoreReported: true, guessesReason: false })
    const line = storeFullLine({ neededBytes: 3 * MIB + 1 })
    expect(line.key).toBe('vault.store.full')
    expect(line.readable).toBe('4 MB')
  })
})

describe('how much room a write needs', () => {
  it('adds the write size to the store reported use and includes chunk overhead', () => {
    const needs = writeNeeds({
      report: { limit: 100 * MIB, used: 10 * MIB },
      writeBytes: 5 * MIB,
      chunkOverhead: 4096,
    })
    expect(needs.needs).toBe(5 * MIB + 4096)
    expect(needs.includesChunkOverhead).toBe(true)
    expect(needs.checkedOncePerWrite).toBe(true)
  })

  it('pre-checks against the store report and refuses a write that would eat the reserve', () => {
    const roomy = storePreCheck({
      report: { limit: 100 * MIB, used: 10 * MIB },
      writeBytes: 5 * MIB,
      chunkOverhead: 0,
    })
    expect(roomy.ran).toBe(true)
    expect(roomy.allowed).toBe(true)
    expect(roomy.source).toBe('storeReport')
    const tight = storePreCheck({
      report: { limit: 100 * MIB, used: 100 * MIB - 2 * MIB },
      writeBytes: 2 * MIB,
      chunkOverhead: 0,
    })
    expect(tight.allowed).toBe(false)
    expect(tight.neededBytes).toBe(STORE_RESERVE_BYTES)
  })

  it('runs no pre-check when the store reports no limit', () => {
    const check = storePreCheck({
      report: { limit: null, used: 0 },
      writeBytes: MIB,
      chunkOverhead: 0,
    })
    expect(check.ran).toBe(false)
    expect(check.allowed).toBe(true)
    expect(check.roomLeft).toBeNull()
  })
})

describe('a full store during a chunked upload', () => {
  it('stops at the failed chunk and writes no manifest', () => {
    const stopped = chunkedUploadFull({
      failedIndex: 4,
      confirmedIndex: 3,
      neededBytes: 2 * MIB,
      hoursSinceFailure: 1,
    })
    expect(stopped.stoppedAt).toBe(4)
    expect(stopped.manifestWritten).toBe(false)
    expect(stopped.report).toEqual({ chunkIndex: 4, neededBytes: 2 * MIB })
    expect(stopped.resumeFrom).toBe(4)
  })

  it('starts from the beginning after the partial chunks are cleaned up', () => {
    expect(
      chunkedUploadFull({
        failedIndex: 4,
        confirmedIndex: 3,
        neededBytes: 1,
        hoursSinceFailure: 24,
      }).resumeFrom,
    ).toBe(0)
  })
})

describe('a person who frees space', () => {
  it('shows three groups and no names', () => {
    const view = storageView({
      items: { count: 10, bytes: 1000 },
      versions: { count: 40, bytes: 400 },
      conflicts: { count: 2, bytes: 60 },
    })
    expect(view.total).toBe(1460)
    expect(view.listsNames).toBe(false)
    expect(view.listsItems).toBe(false)
  })

  it('removes old versions only after confirmation, keeping current and branches', () => {
    const unconfirmed = removeOldVersions({ count: 20, bytes: 200, confirmed: false })
    expect(unconfirmed.runs).toBe(false)
    expect(unconfirmed.removes).toBe(0)
    const confirmed = removeOldVersions({ count: 20, bytes: 200, confirmed: true })
    expect(confirmed.removes).toBe(20)
    expect(confirmed.keepsCurrent).toBe(true)
    expect(confirmed.keepsConflictBranches).toBe(true)
    expect(confirmed.recorded).toEqual({ count: 20, bytes: 200 })
  })
})

describe('a store that is full because of conflicts', () => {
  it('counts branch space separately and never removes a branch on its own', () => {
    const space = conflictSpace({
      branches: [
        { bytes: 100, held: false },
        { bytes: 50, held: true },
      ],
    })
    expect(space.bytes).toBe(150)
    expect(space.openConflictList).toBe(true)
    expect(space.removesBranchesOnItsOwn).toBe(false)
    expect(space.holdPreventsRemoval).toBe(true)
  })

  it('frees the branch space only when the branch is removed', () => {
    expect(conflictBranchRemoved({ before: 150, branchBytes: 100 })).toEqual({
      after: 50,
      frees: true,
    })
  })
})

describe('a write that fits but leaves no room to delete', () => {
  it('refuses a write that would leave less than the reserve, naming the reserve', () => {
    const refused = reserveCheck({ roomLeft: 2 * MIB, writeBytes: 2 * MIB })
    expect(refused.allowed).toBe(false)
    expect(refused.reason).toBe('reserve')
    expect(refused.perStore).toBe(true)
    expect(reserveCheck({ roomLeft: 10 * MIB, writeBytes: 2 * MIB }).allowed).toBe(true)
  })

  it('states the reserve in the help rather than hiding it', () => {
    expect(reserveIsStated()).toEqual({
      inHelp: true,
      hiddenQuota: false,
      bytes: STORE_RESERVE_BYTES,
    })
  })
})

describe('a full store on a device that cannot sync', () => {
  it('keeps reads working and accepts a local write up to the local cap', () => {
    const accepted = localWhileStoreFull({ localCap: 100, queued: 10, writing: 1 })
    expect(accepted.readsWork).toBe(true)
    expect(accepted.writeAccepted).toBe(true)
    expect(accepted.markedWaiting).toBe(true)
    expect(accepted.refusedWithFullStoreMessage).toBe(false)
    const refused = localWhileStoreFull({ localCap: 100, queued: 100, writing: 1 })
    expect(refused.writeAccepted).toBe(false)
    expect(refused.refusedWithFullStoreMessage).toBe(true)
  })

  it('uploads the queued changes in sequence order after space is freed', () => {
    expect(syncAfterSpaceFreed({ queuedSequence: [3, 1, 2] }).uploadsInOrder).toEqual([1, 2, 3])
  })
})

describe('a full store and a hold', () => {
  it('names held items by size, opens the holds list and removes nothing', () => {
    const held = heldItems({ held: [{ bytes: 100 }, { bytes: 50 }] })
    expect(held.bytes).toBe(150)
    expect(held.listedBySize).toBe(true)
    expect(held.listedByName).toBe(false)
    expect(held.openHoldsList).toBe(true)
    expect(held.removesHeldToFreeRoom).toBe(false)
    expect(held.skippedCleanupRecorded).toBe(true)
  })

  it('lets the next cleanup remove a released item if retention allows', () => {
    expect(releaseAllowsCleanup()).toEqual({
      nextCleanupMayRemove: true,
      onlyIfRetentionAllows: true,
    })
  })
})

describe('a full store during a vault move', () => {
  it('needs room for the destination plus the reserve', () => {
    const plan = moveSpacePlan({ destinationBytes: 10 * MIB, roomLeft: 20 * MIB })
    expect(plan.requiredBytes).toBe(10 * MIB + STORE_RESERVE_BYTES)
    expect(plan.allowed).toBe(true)
    expect(plan.needsTwoCopies).toBe(true)
    expect(moveSpacePlan({ destinationBytes: 10 * MIB, roomLeft: 10 * MIB }).allowed).toBe(false)
  })

  it('leaves the source readable and removes the partial destination', () => {
    expect(failedMove()).toEqual({
      sourceReadable: true,
      partialDestinationRemoved: true,
      sourceRemovedAfterManifest: false,
      retryStartsFromSource: true,
    })
  })
})

describe('what a full store cannot promise', () => {
  it('states seven limits and never weakens a permission check', () => {
    expect(FULL_STORE_LIMITS).toHaveLength(7)
    expect(fullStoreLimits()).toEqual([...FULL_STORE_LIMITS])
    expect(FULL_STORE_LIMITS).toContain('itCannotMakeRoomByItself')
    expect(securityWinsOverSpaceHere()).toEqual({
      resolvesFor: 'security',
      recordedAs: 'decision',
      autoFreeingWeakened: false,
    })
  })
})

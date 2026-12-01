import { describe, expect, it } from 'vitest'
import {
  APPLY_BATCH_ENVELOPES,
  APPLY_RETRIES,
  CATCH_UP_LIMITS,
  HORIZON_WARN_DAYS,
  OFFLINE_HORIZON_DAYS,
  QUEUE_MAX_BYTES,
  QUEUE_MAX_WRITES,
  RECOVERY_VIEW_DAYS,
  RESYNC_CHUNK_BYTES,
  applyBatch,
  catchUpLimits,
  catchUpSummary,
  drift,
  horizon,
  indexRebuild,
  keyStateOnReturn,
  resync,
  sharedVaultCatchUp,
  writeQueue,
} from '../src/private-vault'

const MIB = 1024 * 1024
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

describe('catch up limits', () => {
  it('states the six things a long absence cannot promise', () => {
    expect(catchUpLimits()).toEqual(CATCH_UP_LIMITS)
    expect(CATCH_UP_LIMITS.length).toBe(6)
    expect(CATCH_UP_LIMITS).toContain('aConflictFromTheAbsenceNeedsAPersonToResolveIt')
  })

  it('returns the same list on every call', () => {
    expect(catchUpLimits()).toBe(CATCH_UP_LIMITS)
  })
})

describe('horizon', () => {
  it('catches up from the log inside ninety days and resyncs beyond it', () => {
    expect(OFFLINE_HORIZON_DAYS).toBe(90)
    expect(horizon({ daysOffline: 90 }).catchesUpFromTheLog).toBe(true)
    expect(horizon({ daysOffline: 90 }).needsFullResync).toBe(false)
    expect(horizon({ daysOffline: 91 }).needsFullResync).toBe(true)
  })

  it('warns at sixty and eighty five days', () => {
    expect(HORIZON_WARN_DAYS).toEqual([60, 85])
    expect(horizon({ daysOffline: 59 }).warnsNow).toBe(false)
    expect(horizon({ daysOffline: 60 }).warnsNow).toBe(true)
    expect(horizon({ daysOffline: 86 }).warnsNow).toBe(true)
  })

  it('measures the horizon on the server clock', () => {
    expect(horizon({ daysOffline: 3 }).measuredOnServerClock).toBe(true)
  })
})

describe('applyBatch', () => {
  it('applies in order in batches of two hundred and never opens a body', () => {
    const apply = applyBatch({ sequenceGap: false, failedEnvelope: false })
    expect(apply.appliesInOrder).toBe(true)
    expect(APPLY_BATCH_ENVELOPES).toBe(200)
    expect(apply.batchSize).toBe(200)
    expect(apply.decryptsBodies).toBe(false)
    expect(apply.resumable).toBe(true)
  })

  it('stops at a gap and keeps going past a conflict', () => {
    expect(applyBatch({ sequenceGap: true, failedEnvelope: false }).gapStopsTheApply).toBe(true)
    expect(
      applyBatch({ sequenceGap: false, failedEnvelope: false }).conflictsDoNotStopTheRest,
    ).toBe(true)
  })

  it('retries three times then marks the envelope failed', () => {
    const failed = applyBatch({ sequenceGap: false, failedEnvelope: true })
    expect(APPLY_RETRIES).toBe(3)
    expect(failed.retries).toBe(3)
    expect(failed.failedEnvelopeMarked).toBe(true)
  })
})

describe('writeQueue', () => {
  it('holds ciphertext only under a cap of five thousand writes or two hundred mebibytes', () => {
    const queue = writeQueue({ writes: 10, bytes: MIB })
    expect(queue.holdsCiphertextOnly).toBe(true)
    expect(QUEUE_MAX_WRITES).toBe(5000)
    expect(QUEUE_MAX_BYTES).toBe(200 * MIB)
    expect(queue.maxWrites).toBe(5000)
    expect(queue.maxBytes).toBe(200 * MIB)
  })

  it('warns at eighty percent and stops accepting at the cap', () => {
    expect(writeQueue({ writes: 3900, bytes: 0 }).warns).toBe(false)
    expect(writeQueue({ writes: 4000, bytes: 0 }).warns).toBe(true)
    expect(writeQueue({ writes: 5000, bytes: 0 }).atCap).toBe(true)
    expect(writeQueue({ writes: 0, bytes: 200 * MIB }).atCap).toBe(true)
  })

  it('replays in write order and keeps a seven day recovery view', () => {
    const queue = writeQueue({ writes: 1, bytes: 1 })
    expect(queue.replaysInWriteOrder).toBe(true)
    expect(queue.dropsOldestFirstWhenForced).toBe(true)
    expect(RECOVERY_VIEW_DAYS).toBe(7)
    expect(queue.recoveryViewDays).toBe(7)
  })
})

describe('keyStateOnReturn', () => {
  it('fetches the key state first and syncs when nothing changed', () => {
    const state = keyStateOnReturn({ revoked: false, epochChanged: false, canUnwrapNewKey: true })
    expect(state.fetchesKeyStateFirst).toBe(true)
    expect(state.canSync).toBe(true)
    expect(state.mustFetchNewWrap).toBe(false)
    expect(state.treatedAsRemoved).toBe(false)
  })

  it('fetches the new wrap after a rotation', () => {
    const state = keyStateOnReturn({ revoked: false, epochChanged: true, canUnwrapNewKey: true })
    expect(state.mustFetchNewWrap).toBe(true)
    expect(state.canSync).toBe(true)
  })

  it('treats a revoked device, or one left out of the wrap, as removed', () => {
    const revoked = keyStateOnReturn({ revoked: true, epochChanged: false, canUnwrapNewKey: true })
    expect(revoked.canSync).toBe(false)
    expect(revoked.treatedAsRemoved).toBe(true)
    expect(revoked.offersExportBeforeWipe).toBe(true)
    const leftOut = keyStateOnReturn({ revoked: false, epochChanged: true, canUnwrapNewKey: false })
    expect(leftOut.treatedAsRemoved).toBe(true)
    expect(leftOut.neverGuessesAnEpoch).toBe(true)
  })
})

describe('drift', () => {
  it('notices a drift over five minutes and blocks beyond twenty four hours', () => {
    expect(drift({ driftMs: 5 * MINUTE }).noticeShown).toBe(false)
    expect(drift({ driftMs: 6 * MINUTE }).noticeShown).toBe(true)
    expect(drift({ driftMs: HOUR }).blocksTheVault).toBe(false)
    expect(drift({ driftMs: 25 * HOUR }).blocksTheVault).toBe(true)
  })

  it('judges freshness on the server time and never rewrites an envelope time', () => {
    const drifted = drift({ driftMs: 25 * HOUR })
    expect(drifted.usesServerTime).toBe(true)
    expect(drifted.rewritesEnvelopeTimes).toBe(false)
    expect(drifted.asksAboutTheClockNotTheZone).toBe(true)
  })
})

describe('resync', () => {
  it('refuses when the free space is less than twice the incoming size', () => {
    expect(resync({ incomingBytes: 100 * MIB, freeBytes: 200 * MIB }).refusesForRoom).toBe(false)
    expect(resync({ incomingBytes: 100 * MIB, freeBytes: 199 * MIB }).refusesForRoom).toBe(true)
    expect(resync({ incomingBytes: 100 * MIB, freeBytes: 199 * MIB }).reportsSizeFirst).toBe(true)
  })

  it('fetches in fifty mebibyte chunks and keeps bodies on demand', () => {
    const job = resync({ incomingBytes: 10 * MIB, freeBytes: 100 * MIB })
    expect(RESYNC_CHUNK_BYTES).toBe(50 * MIB)
    expect(job.chunkBytes).toBe(50 * MIB)
    expect(job.bodiesOnDemand).toBe(true)
    expect(job.resumableAfterCancel).toBe(true)
  })

  it('offers the web client when the vault cannot fit on the device', () => {
    expect(
      resync({ incomingBytes: 500 * MIB, freeBytes: 100 * MIB }).offersWebClientWhenTooLarge,
    ).toBe(true)
    expect(resync({ incomingBytes: 10 * MIB, freeBytes: 100 * MIB }).canSyncOnlyRecentDays).toBe(30)
  })
})

describe('indexRebuild', () => {
  it('shows the incomplete line until the applied sequence reaches the head', () => {
    expect(indexRebuild({ appliedSeq: 10, headSeq: 20 }).incompleteLine).toBe(true)
    expect(indexRebuild({ appliedSeq: 20, headSeq: 20 }).incompleteLine).toBe(false)
  })

  it('moves with the store and never decrypts a body', () => {
    const rebuild = indexRebuild({ appliedSeq: 5, headSeq: 9 })
    expect(rebuild.indexMovesWithTheStore).toBe(true)
    expect(rebuild.neverDecryptsBodies).toBe(true)
    expect(rebuild.resumesFromLastIndexedSequence).toBe(true)
    expect(rebuild.rebuildsFromMetadata).toBe(true)
  })
})

describe('sharedVaultCatchUp', () => {
  it('removes what access was lost to before it can be opened', () => {
    const caught = sharedVaultCatchUp({ accessLost: true })
    expect(caught.removesLocally).toBe(true)
    expect(caught.removesBeforeItCanBeOpened).toBe(true)
    expect(caught.leavesALineForOneSession).toBe(true)
  })

  it('leaves a kept item alone and shows a retry when its key is missing', () => {
    const kept = sharedVaultCatchUp({ accessLost: false })
    expect(kept.removesLocally).toBe(false)
    expect(kept.fetchesTheNewWrapForLaterEnvelopes).toBe(true)
    expect(kept.showsLockedWithRetryRatherThanAnError).toBe(true)
  })
})

describe('catchUpSummary', () => {
  it('counts what changed and names at most five items', () => {
    const summary = catchUpSummary({
      changed: 9,
      added: 2,
      removed: 1,
      conflicts: 3,
      queued: 4,
      deviceRemoved: false,
    })
    expect(summary.counts).toEqual({ changed: 9, added: 2, removed: 1, conflicts: 3, queued: 4 })
    expect(summary.namedItems).toBe(5)
    expect(summary.titlesOnlyNoContent).toBe(true)
  })

  it('names fewer when fewer changed', () => {
    const summary = catchUpSummary({
      changed: 1,
      added: 1,
      removed: 0,
      conflicts: 0,
      queued: 0,
      deviceRemoved: false,
    })
    expect(summary.namedItems).toBe(2)
    expect(summary.statesKeyChange).toBe(true)
    expect(summary.oncePerCatchUp).toBe(true)
  })

  it('shows only the removal when the device was removed', () => {
    const summary = catchUpSummary({
      changed: 0,
      added: 0,
      removed: 0,
      conflicts: 0,
      queued: 0,
      deviceRemoved: true,
    })
    expect(summary.deviceRemovedIsTheOnlyThingShown).toBe(true)
  })
})

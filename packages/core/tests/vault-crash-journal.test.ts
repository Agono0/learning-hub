import { describe, expect, it } from 'vitest'
import {
  CRASH_SAFETY_LIMITS,
  ORPHAN_MIN_AGE_MINUTES,
  SWEEP_BUDGET_MS,
  UPLOAD_IDEMPOTENCY_EXPIRY_HOURS,
  crashDuringCeremony,
  crashMessage,
  crashSafetyLimits,
  crashWhileLocked,
  interruptedThenSuperseded,
  interruptedUpload,
  journalWrite,
  platformParity,
  repairSweep,
  tornWrite,
} from '../src/private-vault'

describe('crash safety limits', () => {
  it('states the six things a journal cannot promise', () => {
    expect(crashSafetyLimits()).toEqual(CRASH_SAFETY_LIMITS)
    expect(CRASH_SAFETY_LIMITS.length).toBe(6)
    expect(CRASH_SAFETY_LIMITS).toContain('cannotUndoARepair')
  })

  it('returns the same list on every call', () => {
    expect(crashSafetyLimits()).toBe(CRASH_SAFETY_LIMITS)
  })
})

describe('journalWrite', () => {
  it('records hashes and versions and no plaintext or key material', () => {
    const journal = journalWrite({ flushedBeforeTheRowUpdate: true })
    expect(journal.recordFields).toEqual([
      'itemId',
      'newCiphertextHash',
      'newVersion',
      'previousVersion',
    ])
    expect(journal.containsPlaintext).toBe(false)
    expect(journal.containsKeyMaterial).toBe(false)
  })

  it('awaits the flush and checks the journal before serving any item', () => {
    expect(journalWrite({ flushedBeforeTheRowUpdate: true }).flushAwaited).toBe(true)
    expect(journalWrite({ flushedBeforeTheRowUpdate: false }).flushAwaited).toBe(false)
    expect(
      journalWrite({ flushedBeforeTheRowUpdate: true }).journalCheckBeforeAnyItemIsServed,
    ).toBe(true)
    expect(journalWrite({ flushedBeforeTheRowUpdate: true }).perStoreNotPerItem).toBe(true)
  })
})

describe('tornWrite', () => {
  it('leaves the old version when the stop comes before the rename', () => {
    expect(
      tornWrite({ stoppedAfter: 'tempBlob', referencedBlobExists: true, hashMatches: false })
        .outcome,
    ).toBe('oldVersion')
    expect(
      tornWrite({ stoppedAfter: 'journal', referencedBlobExists: true, hashMatches: false })
        .outcome,
    ).toBe('oldVersion')
  })

  it('leaves an orphan the sweep deletes after the rename', () => {
    const afterRename = tornWrite({
      stoppedAfter: 'rename',
      referencedBlobExists: true,
      hashMatches: true,
    })
    expect(afterRename.outcome).toBe('orphanBlob')
    expect(afterRename.repairSweepDeletesTheOrphan).toBe(true)
  })

  it('applies a matching blob after the row update and routes a mismatch to corruption', () => {
    expect(
      tornWrite({ stoppedAfter: 'rowUpdate', referencedBlobExists: true, hashMatches: true })
        .outcome,
    ).toBe('applied')
    const corrupt = tornWrite({
      stoppedAfter: 'rowUpdate',
      referencedBlobExists: true,
      hashMatches: false,
    })
    expect(corrupt.outcome).toBe('corruption')
    expect(corrupt.decryptsToOneCompleteVersion).toBe(false)
    expect(corrupt.partiallyApplied).toBe(false)
  })
})

describe('interruptedThenSuperseded', () => {
  it('lets a newer remote version win and keeps the local write as a copy', () => {
    const superseded = interruptedThenSuperseded({ localVersion: 3, remoteVersion: 5 })
    expect(superseded.newerRemoteWins).toBe(true)
    expect(superseded.keptAsAConflictCopy).toBe(true)
    expect(superseded.treatedAsASuccessfulSync).toBe(false)
    expect(superseded.stillPendingUpload).toBe(true)
  })

  it('keeps a local write that nothing superseded and never retries after a conflict', () => {
    const kept = interruptedThenSuperseded({ localVersion: 5, remoteVersion: 5 })
    expect(kept.newerRemoteWins).toBe(false)
    expect(kept.keptAsAConflictCopy).toBe(false)
    expect(kept.retriedAfterTheConflictResolves).toBe(false)
    expect(kept.versionMismatchMeansDiscard).toBe(true)
  })
})

describe('crashDuringCeremony', () => {
  it('never leaves a key without a record', () => {
    for (const crashedAfter of ['none', 'localTransaction', 'announcement'] as const) {
      const crashed = crashDuringCeremony({ crashedAfter })
      expect(crashed.keyWithoutARecord).toBe(false)
      expect(crashed.wrappedKeyAndDeviceRecordInOneTransaction).toBe(true)
    }
  })

  it('discards an unannounced device and repairs an announced one by fetching', () => {
    const unannounced = crashDuringCeremony({ crashedAfter: 'localTransaction' })
    expect(unannounced.unannouncedDeviceDiscardedOnNextStart).toBe(true)
    expect(unannounced.invisibleInTheDeviceList).toBe(true)
    const announced = crashDuringCeremony({ crashedAfter: 'announcement' })
    expect(announced.repairedByFetching).toBe(true)
    expect(announced.ceremonyRepeatedWithOneMessage).toBe(true)
    expect(crashDuringCeremony({ crashedAfter: 'none' }).ceremonyRepeatedWithOneMessage).toBe(false)
  })
})

describe('repairSweep', () => {
  it('runs inside two seconds before the store is served and reports counts', () => {
    const sweep = repairSweep({ records: 4, applied: 2, discarded: 1, orphans: 3 })
    expect(SWEEP_BUDGET_MS).toBe(2000)
    expect(sweep.budgetMs).toBe(2000)
    expect(sweep.runsBeforeTheStoreIsServed).toBe(true)
    expect(sweep.summary).toEqual({ applied: 2, discarded: 1, deleted: 3 })
    expect(ORPHAN_MIN_AGE_MINUTES).toBe(60)
    expect(sweep.deletesOrphansOlderThanMinutes).toBe(60)
  })

  it('is idempotent and never deletes a referenced blob', () => {
    const sweep = repairSweep({ records: 1, applied: 1, discarded: 0, orphans: 0 })
    expect(sweep.idempotent).toBe(true)
    expect(sweep.changesOnASecondRun).toBe(0)
    expect(sweep.deletesAReferencedBlob).toBe(false)
    expect(sweep.stopsAtARecordBoundary).toBe(true)
  })
})

describe('interruptedUpload', () => {
  it('retries with the same key and never makes a partial upload visible', () => {
    const upload = interruptedUpload({ sameKeyDifferentBytes: false })
    expect(upload.partialUploadVisibleToAnotherDevice).toBe(false)
    expect(upload.retryWithTheSameKeyCompletesIt).toBe(true)
    expect(upload.refusedWithDifferentBytes).toBe(false)
    expect(upload.itemStaysPendingLocally).toBe(true)
  })

  it('refuses different bytes under the same key and expires an abandoned upload', () => {
    expect(interruptedUpload({ sameKeyDifferentBytes: true }).refusedWithDifferentBytes).toBe(true)
    expect(UPLOAD_IDEMPOTENCY_EXPIRY_HOURS).toBe(24)
    expect(interruptedUpload({ sameKeyDifferentBytes: false }).expiresAfterHours).toBe(24)
    expect(interruptedUpload({ sameKeyDifferentBytes: false }).idempotencyKeyIsAHash).toBe(true)
  })
})

describe('crashMessage', () => {
  it('appears once per crash with counts and no stack trace', () => {
    const message = crashMessage({
      crashMarkerPresent: true,
      completed: 2,
      notCompleted: 1,
      draftsRecoverable: true,
    })
    expect(message.shown).toBe(true)
    expect(message.namesCompletedAndNotCompletedCounts).toBe(true)
    expect(message.offersDraftRecovery).toBe(true)
    expect(message.showsAPathOrStackTrace).toBe(false)
    expect(message.oncePerCrash).toBe(true)
  })

  it('shows nothing after a clean start', () => {
    const clean = crashMessage({
      crashMarkerPresent: false,
      completed: 0,
      notCompleted: 0,
      draftsRecoverable: false,
    })
    expect(clean.shown).toBe(false)
    expect(clean.offersDraftRecovery).toBe(false)
  })
})

describe('crashWhileLocked', () => {
  it('sweeps without a key and opens the store locked', () => {
    const locked = crashWhileLocked({ vaultLocked: true })
    expect(locked.sweepRunsWithoutAKey).toBe(true)
    expect(locked.needsToDecryptAnything).toBe(false)
    expect(locked.refusesASweepThatWouldNeedAKey).toBe(true)
    expect(locked.storeOpensLocked).toBe(true)
    expect(locked.messageShownWhileLocked).toBe(false)
  })

  it('writes the crash marker before any content is served', () => {
    expect(crashWhileLocked({ vaultLocked: false }).crashMarkerWrittenBeforeContentIsServed).toBe(
      true,
    )
  })
})

describe('platformParity', () => {
  it('uses the same journal and budget everywhere', () => {
    const atomic = platformParity({ platformHasAtomicRename: true })
    expect(atomic.sameJournalFormat).toBe(true)
    expect(atomic.sameSweepBudgetMs).toBe(2000)
    expect(atomic.sequence).toEqual(['writeTemp', 'rename'])
    expect(atomic.gapStatedInTheNotes).toBe(false)
  })

  it('states the gap where a platform has no atomic rename', () => {
    const withoutRename = platformParity({ platformHasAtomicRename: false })
    expect(withoutRename.sequence).toEqual(['write', 'verify', 'delete'])
    expect(withoutRename.gapStatedInTheNotes).toBe(true)
    expect(withoutRename.listedInTheParityTable).toBe(true)
    expect(withoutRename.checkedOnEveryRelease).toBe(true)
  })
})

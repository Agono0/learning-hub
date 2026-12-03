import { describe, expect, it } from 'vitest'
import {
  REMOTE_WIPE_LIMITS,
  WIPE_ATTEMPTS_PER_START,
  WIPE_CLOSING_MESSAGE_SECONDS,
  WIPE_QUEUE_DAYS,
  WIPE_WRITE_WAIT_SECONDS,
  adminWipe,
  remoteWipe,
  remoteWipeLimits,
  wipeAndOfflineQueue,
  wipeCompletionReport,
  wipeFailsPartway,
  wipeNeverConnects,
  wipeReach,
  wipeRecord,
  wipeWhileOnline,
} from '../src/private-vault'

describe('remote wipe limits', () => {
  it('states the six things a wipe cannot promise', () => {
    expect(remoteWipeLimits()).toEqual(REMOTE_WIPE_LIMITS)
    expect(REMOTE_WIPE_LIMITS.length).toBe(6)
    expect(REMOTE_WIPE_LIMITS).toContain('cannotUndoItself')
  })

  it('returns the same list on every call', () => {
    expect(remoteWipeLimits()).toBe(REMOTE_WIPE_LIMITS)
  })
})

describe('remoteWipe', () => {
  it('destroys the key first and never touches the service copy', () => {
    const wipe = remoteWipe({ deviceNameConfirmed: true })
    expect(wipe.destroysInOrder[0]).toBe('wrappedKey')
    expect(wipe.destroysInOrder).toContain('refreshToken')
    expect(wipe.touchesTheServiceCopy).toBe(false)
    expect(wipe.removesTheRefreshToken).toBe(true)
  })

  it('confirms the device by name before it is queued and is irreversible', () => {
    expect(
      remoteWipe({ deviceNameConfirmed: false }).confirmsTheDeviceByNameAndLastConnection,
    ).toBe(false)
    expect(remoteWipe({ deviceNameConfirmed: true }).irreversibleOnTheDevice).toBe(true)
    expect(remoteWipe({ deviceNameConfirmed: true }).queuedOnTheService).toBe(true)
  })
})

describe('wipeReach', () => {
  it('reaches the app directory and the key store entry only', () => {
    const reach = wipeReach()
    expect(reach.reaches).toEqual([
      'appPrivateDirectory',
      'keyStoreEntry',
      'cache',
      'ownDomainCookies',
    ])
    expect(reach.touchesAPathOutsideTheAppDirectory).toBe(false)
  })

  it('names the four places it does not reach', () => {
    const reach = wipeReach()
    expect(reach.doesNotReach.length).toBe(4)
    expect(reach.doesNotReach).toContain('aBackupInThePersonsOwnCloud')
    expect(reach.listsTheFourPlacesBeforeConfirmation).toBe(true)
  })
})

describe('wipeNeverConnects', () => {
  it('stays pending and expires after ninety days without claiming a wipe', () => {
    expect(WIPE_QUEUE_DAYS).toBe(90)
    expect(wipeNeverConnects({ daysQueued: 10 }).state).toBe('pendingWipe')
    expect(wipeNeverConnects({ daysQueued: 90 }).state).toBe('expired')
    expect(wipeNeverConnects({ daysQueued: 10 }).claimsTheDeviceWasWiped).toBe(false)
  })

  it('revokes the token at queue time and keeps cached content readable', () => {
    const pending = wipeNeverConnects({ daysQueued: 3 })
    expect(pending.tokenRevokedAtQueueTime).toBe(true)
    expect(pending.saysCachedContentStaysReadable).toBe(true)
    expect(pending.keptInTheRecordAfterExpiry).toBe(true)
  })
})

describe('wipeFailsPartway', () => {
  it('leaves nothing readable after a failure past the key step', () => {
    const failed = wipeFailsPartway({ failedStep: 'store', attemptsThisStart: 1 })
    expect(failed.readableAfterAFailurePastTheKey).toBe(false)
    expect(failed.contentReadableIfTheKeyStepFailed).toBe(false)
    expect(failed.failedStepRecorded).toBe('store')
  })

  it('leaves content readable only when the key step itself failed', () => {
    expect(
      wipeFailsPartway({ failedStep: 'wrappedKey', attemptsThisStart: 1 })
        .contentReadableIfTheKeyStepFailed,
    ).toBe(true)
  })

  it('retries three times per start and asks for a manual removal after that', () => {
    expect(WIPE_ATTEMPTS_PER_START).toBe(3)
    expect(
      wipeFailsPartway({ failedStep: 'cache', attemptsThisStart: 1 }).retriesOnTheNextStart,
    ).toBe(true)
    expect(
      wipeFailsPartway({ failedStep: 'cache', attemptsThisStart: 3 })
        .reportsThatManualRemovalIsNeeded,
    ).toBe(true)
    expect(wipeFailsPartway({ failedStep: 'cache', attemptsThisStart: 1 }).staysPending).toBe(true)
  })
})

describe('wipeCompletionReport', () => {
  it('accepts a signed report for a known wipe and refuses an unsigned one', () => {
    expect(
      wipeCompletionReport({ signedWithTheDeviceKey: true, knownWipeId: true }).marksTheWipeDone,
    ).toBe(true)
    const unsigned = wipeCompletionReport({ signedWithTheDeviceKey: false, knownWipeId: true })
    expect(unsigned.accepted).toBe(false)
    expect(unsigned.refusedUnsignedReport).toBe(true)
  })

  it('carries no content and proves no byte level erasure', () => {
    const report = wipeCompletionReport({ signedWithTheDeviceKey: true, knownWipeId: false })
    expect(report.accepted).toBe(false)
    expect(report.carriesContent).toBe(false)
    expect(report.provesEveryByteIsGone).toBe(false)
  })
})

describe('wipeWhileOnline', () => {
  it('runs inside a minute, shows a closing message and no sign in screen', () => {
    const online = wipeWhileOnline({ midWrite: false })
    expect(online.runsWithinSeconds).toBe(60)
    expect(WIPE_CLOSING_MESSAGE_SECONDS).toBe(5)
    expect(online.closingMessageSeconds).toBe(5)
    expect(online.showsASignInScreenAfterwards).toBe(false)
    expect(online.storeEmptyAfterwards).toBe(true)
  })

  it('waits for a write in flight with a ten second cap', () => {
    expect(wipeWhileOnline({ midWrite: true }).waitsForTheWriteToCommitOrFail).toBe(true)
    expect(WIPE_WRITE_WAIT_SECONDS).toBe(10)
    expect(wipeWhileOnline({ midWrite: false }).waitsForTheWriteToCommitOrFail).toBe(false)
  })
})

describe('adminWipe', () => {
  it('needs two admins and a reason from the fixed set', () => {
    expect(adminWipe({ admins: 1, reason: 'lost' }).allowed).toBe(false)
    expect(adminWipe({ admins: 2, reason: 'lost' }).allowed).toBe(true)
    expect(adminWipe({ admins: 2, reason: 'lost' }).reasonSet).toEqual([
      'lost',
      'stolen',
      'departing',
      'suspectedCompromise',
    ])
  })

  it('delays the notice only for a suspected compromise and changes nothing else', () => {
    expect(adminWipe({ admins: 2, reason: 'lost' }).notifiesThePersonAtQueueTime).toBe(true)
    const compromise = adminWipe({ admins: 2, reason: 'suspectedCompromise' })
    expect(compromise.delaysTheNoticeForSuspectedCompromise).toBe(true)
    expect(compromise.notifiesThePersonAtQueueTime).toBe(false)
    expect(compromise.removesThePersonsAccount).toBe(false)
    expect(compromise.changesTheirShares).toBe(false)
  })
})

describe('wipeAndOfflineQueue', () => {
  it('never uploads the pending writes and records the count in one line', () => {
    const queue = wipeAndOfflineQueue({ pendingWrites: 7 })
    expect(queue.uploadsPendingWritesAfterTheWipe).toBe(false)
    expect(queue.pendingCountRecorded).toBe(7)
    expect(queue.showsTheCountInOneLine).toBe(true)
    expect(queue.showsTitles).toBe(false)
  })
})

describe('wipeRecord', () => {
  it('records the times and the count and never content or key material', () => {
    const record = wipeRecord()
    expect(record.fields).toContain('queueTime')
    expect(record.fields).toContain('pendingCount')
    expect(record.holdsTitlesOrContent).toBe(false)
    expect(record.holdsKeyMaterial).toBe(false)
    expect(record.appendOnly).toBe(true)
    expect(record.filterableByState).toBe(true)
  })
})

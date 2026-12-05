import { describe, expect, it } from 'vitest'
import {
  INACTIVE_DEVICE_DAYS,
  SIGN_OUT_RECOVERY_VIEW_DAYS,
  SAVE_WAIT_MS,
  SIGN_OUT_LIMITS,
  WEB_HIDDEN_LOCK_MS,
  WEB_SHORT_LOCK_MS,
  cacheDelete,
  incidentPath,
  keySweep,
  otherSessions,
  removeVersusSignOut,
  signOutLimits,
  signOutSteps,
  switchAccount,
  unsentWork,
  webClient,
} from '../src/private-vault'

const MINUTE = 60 * 1000

describe('sign out limits', () => {
  it('states the six things a sign out cannot do', () => {
    expect(signOutLimits()).toEqual(SIGN_OUT_LIMITS)
    expect(SIGN_OUT_LIMITS.length).toBe(6)
    expect(SIGN_OUT_LIMITS).toContain('aSignOutCannotZeroAKeyThePlatformCopiedIntoItsOwnMemory')
  })

  it('returns the same list on every call', () => {
    expect(signOutLimits()).toBe(SIGN_OUT_LIMITS)
  })
})

describe('signOutSteps', () => {
  it('runs the four steps in the fixed order', () => {
    const steps = signOutSteps({ allStepsSucceeded: true })
    expect(steps.order).toEqual(['endSession', 'zeroKeys', 'deleteCache', 'clearUi'])
    expect(steps.complete).toBe(true)
  })

  it('keeps the person signed in when a step fails', () => {
    const failed = signOutSteps({ allStepsSucceeded: false })
    expect(failed.complete).toBe(false)
    expect(failed.staysSignedInOnFailure).toBe(true)
  })

  it('keeps the device key wrapped and says encrypted content may stay', () => {
    const steps = signOutSteps({ allStepsSucceeded: true })
    expect(steps.deviceKeyStaysWrapped).toBe(true)
    expect(steps.encryptedContentMayStay).toBe(true)
    expect(steps.serverTriggeredRunsTheSameSteps).toBe(true)
  })
})

describe('keySweep', () => {
  it('sweeps twice and waits for a save up to two seconds', () => {
    const sweep = keySweep({ registeredBefore: 3, registeredAfter: 0, saveInFlight: true })
    expect(sweep.sweepsTwice).toBe(true)
    expect(SAVE_WAIT_MS).toBe(2000)
    expect(sweep.waitsForSaveUpToMs).toBe(2000)
    expect(
      keySweep({ registeredBefore: 3, registeredAfter: 0, saveInFlight: false }).waitsForSaveUpToMs,
    ).toBe(0)
  })

  it('logs a defect when a key is still registered', () => {
    const left = keySweep({ registeredBefore: 3, registeredAfter: 1, saveInFlight: false })
    expect(left.leftRegistered).toBe(1)
    expect(left.defectLogged).toBe(true)
    expect(left.countsInDebugLog).toBe(true)
    expect(
      keySweep({ registeredBefore: 3, registeredAfter: 0, saveInFlight: false }).defectLogged,
    ).toBe(false)
  })

  it('holds keys in buffers and admits a platform copy cannot be zeroed', () => {
    const sweep = keySweep({ registeredBefore: 1, registeredAfter: 0, saveInFlight: false })
    expect(sweep.heldInBuffersNotStrings).toBe(true)
    expect(sweep.platformCopiesCannotBeZeroed).toBe(true)
  })
})

describe('cacheDelete', () => {
  it('deletes the vault cache, its previews and the service worker entries', () => {
    const deleted = cacheDelete({ entries: 12 })
    expect(deleted.deletesOwnStorage).toBe(true)
    expect(deleted.deletesThumbnailsAndTemps).toBe(true)
    expect(deleted.clearsServiceWorkerCache).toBe(true)
    expect(deleted.removed).toBe(12)
  })

  it('cannot clear the back forward cache and does not touch downloaded files', () => {
    const deleted = cacheDelete({ entries: 0 })
    expect(deleted.clearsBackForwardCache).toBe(false)
    expect(deleted.deletesDownloadedFiles).toBe(false)
    expect(deleted.crashMarkerFinishesOnNextStart).toBe(true)
  })
})

describe('switchAccount', () => {
  it('signs the first account out fully and gives the second its own keys and cache', () => {
    const switched = switchAccount()
    expect(switched.runsSignOutFirst).toBe(true)
    expect(switched.ownDeviceKeyPerAccount).toBe(true)
    expect(switched.ownCacheNamespacePerAccount).toBe(true)
    expect(switched.ownUnlockPerAccount).toBe(true)
  })

  it('deletes the first account content and shows names only', () => {
    const switched = switchAccount()
    expect(switched.deletesFirstAccountContent).toBe(true)
    expect(switched.showsNameAndAvatarOnly).toBe(true)
    expect(switched.interruptedSwitchLeavesFirstSignedOut).toBe(true)
  })
})

describe('removeVersusSignOut', () => {
  it('keeps the device enrolled on a sign out', () => {
    const out = removeVersusSignOut({ removing: false })
    expect(out.keepsWrappedDeviceKey).toBe(true)
    expect(out.deletesLocalStoreAndQueue).toBe(false)
    expect(out.cannotBeUndoneOnThatDevice).toBe(false)
  })

  it('deletes the key, the store and the queue on a removal', () => {
    const removed = removeVersusSignOut({ removing: true })
    expect(removed.keepsWrappedDeviceKey).toBe(false)
    expect(removed.deletesLocalStoreAndQueue).toBe(true)
    expect(removed.cannotBeUndoneOnThatDevice).toBe(true)
    expect(removed.warnsAboutUnsentWrites).toBe(true)
    expect(removed.differenceStatedInOneSentence).toBe(true)
    expect(removed.deletesTheAccount).toBe(false)
  })
})

describe('webClient', () => {
  it('locks a hidden tab after fifteen minutes', () => {
    expect(WEB_HIDDEN_LOCK_MS).toBe(15 * MINUTE)
    expect(webClient({ hiddenMs: 14 * MINUTE }).locksWhenHidden).toBe(false)
    expect(webClient({ hiddenMs: 15 * MINUTE }).locksWhenHidden).toBe(true)
  })

  it('keeps keys in memory, ends the session on close and never offers remember this device', () => {
    const web = webClient({ hiddenMs: 0 })
    expect(web.noStoreHeaders).toBe(true)
    expect(web.keysInMemoryOnly).toBe(true)
    expect(web.tabCloseEndsSession).toBe(true)
    expect(web.offersRememberThisDevice).toBe(false)
    expect(web.restoreComesBackLocked).toBe(true)
  })

  it('offers a two minute short lock for a shared computer', () => {
    expect(WEB_SHORT_LOCK_MS).toBe(2 * MINUTE)
    expect(webClient({ hiddenMs: 0 }).shortLockOptionMs).toBe(2 * MINUTE)
  })
})

describe('unsentWork', () => {
  it('shows the count and never defaults to discard', () => {
    const queued = unsentWork({ queued: 4 })
    expect(queued.showsCountAndOldestTime).toBe(true)
    expect(queued.offersWaitKeepOrDiscard).toBe(true)
    expect(queued.defaultsToDiscard).toBe(false)
    expect(queued.discardNeedsSecondConfirmation).toBe(true)
  })

  it('keeps ciphertext only and a seven day recovery view', () => {
    const queued = unsentWork({ queued: 1 })
    expect(queued.keepsCiphertextOnly).toBe(true)
    expect(SIGN_OUT_RECOVERY_VIEW_DAYS).toBe(7)
    expect(queued.recoveryViewDays).toBe(7)
    expect(queued.serverTriggeredKeepsTheQueue).toBe(true)
  })

  it('stays quiet when nothing is queued', () => {
    expect(unsentWork({ queued: 0 }).showsCountAndOldestTime).toBe(false)
  })
})

describe('otherSessions', () => {
  it('ends only this device unless the person chose everywhere', () => {
    expect(otherSessions({ signOutEverywhere: false }).endsOnlyThisDevice).toBe(true)
    const everywhere = otherSessions({ signOutEverywhere: true })
    expect(everywhere.endsOnlyThisDevice).toBe(false)
    expect(everywhere.signOutEverywhereEndsEverySession).toBe(true)
  })

  it('removes no device and never shows what a device views', () => {
    const everywhere = otherSessions({ signOutEverywhere: true })
    expect(everywhere.removesDevices).toBe(false)
    expect(everywhere.showsWhatADeviceViews).toBe(false)
    expect(everywhere.deviceListShowsLastActive).toBe(true)
    expect(INACTIVE_DEVICE_DAYS).toBe(30)
    expect(everywhere.inactiveAfterDays).toBe(30)
  })
})

describe('incidentPath', () => {
  it('offers more than a sign out and promises less', () => {
    const path = incidentPath()
    expect(path.offersSignOutEverywhere).toBe(true)
    expect(path.offersPasswordChange).toBe(true)
    expect(path.offersDeviceReview).toBe(true)
    expect(path.offersWorkspaceKeyRotationWithCost).toBe(true)
  })

  it('never promises a copy is revoked and never asks to delete the account', () => {
    const path = incidentPath()
    expect(path.promisesRevokingACopy).toBe(false)
    expect(path.asksToDeleteTheAccount).toBe(false)
    expect(path.writesAnAuditEntry).toBe(true)
  })
})

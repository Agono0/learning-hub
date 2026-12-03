import { describe, expect, it } from 'vitest'
import {
  KEY_STORE_EVENTS,
  KEY_STORE_LIMITS,
  KEY_STORE_MAX_RETRIES,
  KEY_STORE_READ_TIMEOUT_MS,
  afterRecovery,
  changeNotice,
  detectChange,
  keyStoreChange,
  keyStoreEvents,
  keyStoreLimits,
  noSignalPlatform,
  passcodeRemoved,
  recoverAfterInvalidation,
  sharedDeviceChange,
  unexpectedEnrolment,
} from '../src/private-vault'

describe('key store events and limits', () => {
  it('names the six events and the six limits', () => {
    expect(keyStoreEvents()).toEqual(KEY_STORE_EVENTS)
    expect(KEY_STORE_EVENTS.length).toBe(6)
    expect(KEY_STORE_EVENTS).toContain('biometricEnrolled')
    expect(keyStoreLimits()).toEqual(KEY_STORE_LIMITS)
    expect(KEY_STORE_LIMITS.length).toBe(6)
  })

  it('returns the same lists on every call', () => {
    expect(keyStoreEvents()).toBe(KEY_STORE_EVENTS)
    expect(keyStoreLimits()).toBe(KEY_STORE_LIMITS)
  })
})

describe('keyStoreChange', () => {
  it('expects an unreadable key on a known event and checks before the unlock screen', () => {
    const change = keyStoreChange({ event: 'passcodeRemoved', keyStillReadable: false })
    expect(change.knownEvent).toBe(true)
    expect(change.expectsAnUnreadableKey).toBe(true)
    expect(change.recoveryNeeded).toBe(true)
    expect(change.checkedBeforeTheUnlockScreen).toBe(true)
    expect(change.noticeNamesTheEvent).toBe(true)
  })

  it('needs no recovery when the key still reads', () => {
    const change = keyStoreChange({ event: 'biometricEnrolled', keyStillReadable: true })
    expect(change.recoveryNeeded).toBe(false)
    expect(change.loggedWithoutRecovery).toBe(true)
  })

  it('never treats an app update as a key store change', () => {
    expect(keyStoreChange({ event: 'appUpdate', keyStillReadable: true }).knownEvent).toBe(false)
    expect(
      keyStoreChange({ event: 'appUpdate', keyStillReadable: false }).treatsAnAppUpdateAsAChange,
    ).toBe(false)
  })
})

describe('detectChange', () => {
  it('reads once with a small retry budget and writes nothing', () => {
    const readable = detectChange({ readError: false, timedOut: false, keyMatchesCheckValue: true })
    expect(readable.state).toBe('readable')
    expect(readable.readsOnce).toBe(true)
    expect(readable.retriesAtMost).toBe(KEY_STORE_MAX_RETRIES)
    expect(readable.writesDuringDetection).toBe(false)
    expect(KEY_STORE_READ_TIMEOUT_MS).toBe(3000)
    expect(readable.timeoutMs).toBe(3000)
  })

  it('treats a read error or a mismatched key as unreadable', () => {
    expect(
      detectChange({ readError: true, timedOut: false, keyMatchesCheckValue: true }).state,
    ).toBe('unreadable')
    expect(
      detectChange({ readError: false, timedOut: false, keyMatchesCheckValue: false }).state,
    ).toBe('unreadable')
  })

  it('treats a timeout as unknown and never shows platform error text', () => {
    const unknown = detectChange({ readError: true, timedOut: true, keyMatchesCheckValue: true })
    expect(unknown.state).toBe('unknown')
    expect(unknown.showsPlatformErrorText).toBe(false)
    expect(unknown.runsOnABackgroundThread).toBe(true)
  })
})

describe('recoverAfterInvalidation', () => {
  it('runs identity, ceremony, fetch, then deletes the old entry', () => {
    const recovered = recoverAfterInvalidation({ ceremonySucceeded: true })
    expect(recovered.route).toEqual([
      'verifyIdentity',
      'newCeremony',
      'fetchContent',
      'deleteOldEntry',
    ])
    expect(recovered.deletesTheOldEntryAfterTheNewOneIsWritten).toBe(true)
    expect(recovered.deletesTheOldStoreBeforeTheCeremony).toBe(false)
  })

  it('keeps the old store when the ceremony fails', () => {
    const failed = recoverAfterInvalidation({ ceremonySucceeded: false })
    expect(failed.deletesTheOldEntryAfterTheNewOneIsWritten).toBe(false)
    expect(failed.deletesTheOldStoreBeforeTheCeremony).toBe(false)
  })

  it('offers unsent writes first and records key ids without key material', () => {
    const recovered = recoverAfterInvalidation({ ceremonySucceeded: true })
    expect(recovered.offersUnsentWritesFirst).toBe(true)
    expect(recovered.recordsOldAndNewKeyIds).toBe(true)
    expect(recovered.recordsKeyMaterial).toBe(false)
  })
})

describe('changeNotice', () => {
  it('names the event, offers one action and does not alarm', () => {
    const notice = changeNotice({ event: 'biometricEnrolled', shownBefore: false })
    expect(notice.namesTheEventInPlainWords).toBe(true)
    expect(notice.saysContentIsNotLost).toBe(true)
    expect(notice.offersOneAction).toBe('setUpAgain')
    expect(notice.saysCompromised).toBe(false)
  })

  it('never asks for the old pin and shows once per event', () => {
    const notice = changeNotice({ event: 'platformInvalidation', shownBefore: false })
    expect(notice.asksForTheOldPin).toBe(false)
    expect(notice.showsOncePerEvent).toBe(true)
    expect(
      changeNotice({ event: 'platformInvalidation', shownBefore: true }).showsOncePerEvent,
    ).toBe(false)
    expect(notice.sameShapeForEveryEvent).toBe(true)
  })
})

describe('sharedDeviceChange', () => {
  it('detects per account and gives each its own notice', () => {
    const shared = sharedDeviceChange({ accounts: 3, wholeStoreCleared: true })
    expect(shared.detectedPerAccount).toBe(true)
    expect(shared.everyAccountGetsItsOwnNotice).toBe(true)
    expect(shared.noticesAtMost).toBe(3)
  })

  it('keeps other accounts unlocked and touches only its own entry', () => {
    const shared = sharedDeviceChange({ accounts: 3, wholeStoreCleared: false })
    expect(shared.recoveryTouchesOnlyItsAccount).toBe(true)
    expect(shared.otherAccountsStayUnlocked).toBe(true)
    expect(shared.deletesOnlyItsOwnEntry).toBe(true)
    expect(shared.noticesAtMost).toBe(1)
  })
})

describe('noSignalPlatform', () => {
  it('falls back to the read failure and says so', () => {
    const fallback = noSignalPlatform({ platformReportsEvents: false })
    expect(fallback.detectsByReadFailure).toBe(true)
    expect(fallback.namesThePlatformsInTheLimits).toBe(true)
    expect(fallback.namesACause).toBe(false)
  })

  it('names a cause only where the platform reports one, and never guesses', () => {
    expect(noSignalPlatform({ platformReportsEvents: true }).namesACause).toBe(true)
    expect(noSignalPlatform({ platformReportsEvents: true }).guessesAnEventKind).toBe(false)
    expect(noSignalPlatform({ platformReportsEvents: false }).runsBeforeTheUnlockScreen).toBe(true)
    expect(
      noSignalPlatform({ platformReportsEvents: false }).settingsSayWhichPlatformsGiveACause,
    ).toBe(true)
  })
})

describe('passcodeRemoved', () => {
  it('detects through the read failure and names the missing passcode', () => {
    const removed = passcodeRemoved()
    expect(removed.detectedThroughTheReadFailure).toBe(true)
    expect(removed.noticeSaysTheDeviceHasNoPasscode).toBe(true)
    expect(removed.recoveryIsTheSamePath).toBe(true)
    expect(removed.asksToSetAPasscodeFirst).toBe(false)
  })

  it('warns once per session about weaker protection and never refuses to run', () => {
    const removed = passcodeRemoved()
    expect(removed.warnsAboutWeakerProtectionAfterRecovery).toBe(true)
    expect(removed.warningOncePerSession).toBe(true)
    expect(removed.refusesToRun).toBe(false)
  })
})

describe('unexpectedEnrolment', () => {
  it('offers the recovery and the removal and says what an enrolment means', () => {
    const enrolment = unexpectedEnrolment()
    expect(enrolment.offersRecovery).toBe(true)
    expect(enrolment.offersRemoveTheDevice).toBe(true)
    expect(enrolment.saysAnyoneEnrolledCanUnlock).toBe(true)
    expect(enrolment.removesTheEnrolmentItself).toBe(false)
  })

  it('is a security notice that other devices also see', () => {
    const enrolment = unexpectedEnrolment()
    expect(enrolment.recordedAsASecurityNotice).toBe(true)
    expect(enrolment.sentEvenWhenOtherNoticesAreOff).toBe(true)
    expect(enrolment.otherDevicesAreTold).toBe(true)
    expect(enrolment.claimsToKnowWhoEnrolled).toBe(false)
  })
})

describe('afterRecovery', () => {
  it('shows a new enrolment and complete content', () => {
    const after = afterRecovery({ unsentWritesLost: 2 })
    expect(after.deviceListShowsANewEnrolmentTime).toBe(true)
    expect(after.oldEntryGone).toBe(true)
    expect(after.contentCompleteAfterResync).toBe(true)
    expect(after.historyIntactFromTheService).toBe(true)
  })

  it('reports the unsent writes it could not bring back and keeps the pin', () => {
    const after = afterRecovery({ unsentWritesLost: 2 })
    expect(after.lostUnsentWrites).toBe(2)
    expect(after.pinUnchanged).toBe(true)
    expect(after.oldKeyIdInTheAuditRow).toBe(true)
    expect(after.summaryLines).toEqual(['device', 'content', 'history', 'unsentWrites'])
  })
})

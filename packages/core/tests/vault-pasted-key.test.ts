import { describe, expect, it } from 'vitest'
import {
  PASTE_DELAY_SECONDS,
  PASTE_FAILURES_BEFORE_DELAY,
  PASTED_KEY_LIMITS,
  invisibleCharacters,
  insecurePage,
  keyForAnotherAccount,
  keyForm,
  keyInTheWrongField,
  originLine,
  pasteFromAPasswordManager,
  pastedKeyCheck,
  pastedKeyLimits,
  sharedDevicePaste,
} from '../src/private-vault'

describe('pasted key limits', () => {
  it('states the six things a pasted key cannot promise', () => {
    expect(pastedKeyLimits()).toEqual(PASTED_KEY_LIMITS)
    expect(PASTED_KEY_LIMITS.length).toBe(6)
    expect(PASTED_KEY_LIMITS).toContain('cannotPreventAPasteIntoAnotherPage')
  })

  it('returns the same list on every call', () => {
    expect(pastedKeyLimits()).toBe(PASTED_KEY_LIMITS)
  })
})

describe('pastedKeyCheck', () => {
  it('checks format first and then the checksum', () => {
    expect(
      pastedKeyCheck({ formatValid: false, checksumValid: false, failuresInARow: 0 }).message,
    ).toBe('format')
    expect(
      pastedKeyCheck({ formatValid: true, checksumValid: false, failuresInARow: 0 }).message,
    ).toBe('checksum')
    expect(
      pastedKeyCheck({ formatValid: true, checksumValid: true, failuresInARow: 0 }).accepted,
    ).toBe(true)
  })

  it('keeps the key out of storage and clears it afterwards', () => {
    const check = pastedKeyCheck({ formatValid: true, checksumValid: true, failuresInARow: 0 })
    expect(check.writtenToStorage).toBe(false)
    expect(check.clearedAfterTheOperation).toBe(true)
    expect(check.formatCheckedFirst).toBe(true)
    expect(check.checksumCheckedSecond).toBe(true)
  })

  it('delays the next attempt after three failures', () => {
    expect(PASTE_FAILURES_BEFORE_DELAY).toBe(3)
    expect(PASTE_DELAY_SECONDS).toBe(30)
    expect(
      pastedKeyCheck({ formatValid: false, checksumValid: false, failuresInARow: 2 }).delaySeconds,
    ).toBe(0)
    expect(
      pastedKeyCheck({ formatValid: false, checksumValid: false, failuresInARow: 3 }).delaySeconds,
    ).toBe(30)
  })
})

describe('keyForm', () => {
  it('groups four characters with hyphens and excludes look alikes', () => {
    const form = keyForm()
    expect(form.groupSize).toBe(4)
    expect(form.separator).toBe('-')
    expect(form.ambiguousCharactersExcluded).toBe(true)
    expect(form.fixedLength).toBe(true)
  })

  it('accepts the shown form, the stripped form and uneven separators', () => {
    const form = keyForm()
    expect(form.acceptsTheShownForm).toBe(true)
    expect(form.acceptsTheSameStringWithoutSeparators).toBe(true)
    expect(form.acceptsUnevenSeparators).toBe(true)
    expect(form.exampleKeyIsNotReal).toBe(true)
  })
})

describe('keyInTheWrongField', () => {
  it('refuses without echoing the value and logs only the field and time', () => {
    const wrong = keyInTheWrongField({ longerThanAKey: false })
    expect(wrong.refused).toBe(true)
    expect(wrong.echoesTheValue).toBe(false)
    expect(wrong.message).toBe('format')
    expect(wrong.loggedValue).toBe(false)
    expect(wrong.logKeepsFieldNameAndTime).toBe(true)
  })

  it('says the value is too long when it is', () => {
    expect(keyInTheWrongField({ longerThanAKey: true }).message).toBe('tooLong')
  })
})

describe('insecurePage', () => {
  it('shows no paste field over a connection that is not private', () => {
    const insecure = insecurePage({ privateConnection: false, loopbackAddress: false })
    expect(insecure.pasteFieldShown).toBe(false)
    expect(insecure.messageSaysTheConnectionIsNotPrivate).toBe(true)
    expect(insecure.readsTheField).toBe(false)
    expect(insecure.recordsOriginAndTime).toBe(true)
  })

  it('treats a loopback address as private and checks on submit', () => {
    const loopback = insecurePage({ privateConnection: false, loopbackAddress: true })
    expect(loopback.pasteFieldShown).toBe(true)
    expect(loopback.loopbackCountsAsPrivate).toBe(true)
    expect(loopback.checkedOnSubmit).toBe(true)
    expect(insecurePage({ privateConnection: true, loopbackAddress: false }).pasteFieldShown).toBe(
      true,
    )
  })
})

describe('sharedDevicePaste', () => {
  it('offers no remember option on a shared device', () => {
    const shared = sharedDevicePaste({ sharedDevice: true })
    expect(shared.locksOnTabClose).toBe(true)
    expect(shared.offersToRememberTheKey).toBe(false)
    expect(shared.rememberOptionShown).toBe(false)
  })

  it('keeps the derivation cost and the per device setting', () => {
    const personal = sharedDevicePaste({ sharedDevice: false })
    expect(personal.offersToRememberTheKey).toBe(true)
    expect(personal.derivationCostUnchanged).toBe(true)
    expect(personal.settingIsPerDeviceAndNotSynced).toBe(true)
  })
})

describe('keyForAnotherAccount', () => {
  it('refuses a key for another account without naming it', () => {
    const wrong = keyForAnotherAccount({ keyAccountMatches: false })
    expect(wrong.accepted).toBe(false)
    expect(wrong.message).toBe('accountMismatch')
    expect(wrong.namesTheOtherAccount).toBe(false)
    expect(wrong.confirmsTheKeyIsValidElsewhere).toBe(false)
  })

  it('counts the mismatch like any failure and clears the field on switch', () => {
    const wrong = keyForAnotherAccount({ keyAccountMatches: false })
    expect(wrong.countedPerDeviceLikeAnyFailure).toBe(true)
    expect(wrong.fieldClearedOnAccountSwitch).toBe(true)
    expect(keyForAnotherAccount({ keyAccountMatches: true }).accepted).toBe(true)
  })
})

describe('invisibleCharacters', () => {
  it('strips zero width characters and accepts the key', () => {
    const cleaned = invisibleCharacters({ zeroWidthPresent: true, ambiguousOutsideTheFold: false })
    expect(cleaned.stripsZeroWidthAndDirectionMarks).toBe(true)
    expect(cleaned.showsOneCleanupLine).toBe(true)
    expect(cleaned.accepted).toBe(true)
    expect(cleaned.inventsAKeyFromArbitraryText).toBe(false)
  })

  it('refuses an ambiguous character outside the fold and never rewrites the field', () => {
    const refused = invisibleCharacters({ zeroWidthPresent: false, ambiguousOutsideTheFold: true })
    expect(refused.accepted).toBe(false)
    expect(refused.message).toBe('format')
    expect(refused.showsOneCleanupLine).toBe(false)
    expect(refused.rewritesWhatThePersonTyped).toBe(false)
  })
})

describe('pasteFromAPasswordManager', () => {
  it('never asks the browser to store the key and never reads the clipboard', () => {
    const paste = pasteFromAPasswordManager()
    expect(paste.autocompleteSavingTurnedOff).toBe(true)
    expect(paste.asksTheBrowserToStoreTheKey).toBe(false)
    expect(paste.readsTheClipboardOnItsOwn).toBe(false)
    expect(paste.marksTheFieldAsACredentialToSave).toBe(false)
  })

  it('offers a key file instead and detects no manager', () => {
    const paste = pasteFromAPasswordManager()
    expect(paste.offersAKeyFileDownloadInstead).toBe(true)
    expect(paste.detectsAPasswordManager).toBe(false)
  })
})

describe('originLine', () => {
  it('shows the serving origin and refuses a paste from another origin', () => {
    const foreign = originLine({ servedFromTheProductsOrigin: false })
    expect(foreign.showsTheFullOrigin).toBe(true)
    expect(foreign.readFromThePageNotAStoredString).toBe(true)
    expect(foreign.warningColourWhenNotTheProductsOrigin).toBe(true)
    expect(foreign.refusesThePaste).toBe(true)
  })

  it('accepts a paste from the products own origin', () => {
    const own = originLine({ servedFromTheProductsOrigin: true })
    expect(own.refusesThePaste).toBe(false)
    expect(own.warningColourWhenNotTheProductsOrigin).toBe(false)
    expect(own.equalsTheServingOrigin).toBe(true)
  })
})

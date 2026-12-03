import { describe, expect, it } from 'vitest'
import {
  SCAN_LIMITS,
  SCAN_MAX_BYTES,
  SCAN_SHOW_SECONDS,
  codeForm,
  fromScreenshot,
  scanLimits,
  scanMemory,
  sharedDevice,
  showAgain,
  storeScanned,
  usedCode,
} from '../src/private-vault'

const KB = 1024

describe('scan limits', () => {
  it('lists the six things a scan cannot do', () => {
    expect(scanLimits()).toEqual(SCAN_LIMITS)
    expect(SCAN_LIMITS.length).toBe(6)
    expect(SCAN_LIMITS).toContain('aScanCannotProveWhoIssuedACode')
  })

  it('returns the same list on every call', () => {
    expect(scanLimits()).toBe(SCAN_LIMITS)
  })
})

describe('scanMemory', () => {
  it('writes no frame to disk and copies nothing to the photo library', () => {
    const scan = scanMemory({ codeRead: false })
    expect(scan.frameWrittenToDisk).toBe(false)
    expect(scan.copiedToPhotoLibrary).toBe(false)
    expect(scan.stopsAtFirstValidCode).toBe(true)
  })

  it('stops the camera once a code is read', () => {
    expect(scanMemory({ codeRead: true }).cameraStopped).toBe(true)
    expect(scanMemory({ codeRead: false }).cameraStopped).toBe(false)
  })

  it('blocks the preview from the recorder and admits an onlooker can see the screen', () => {
    const scan = scanMemory({ codeRead: true })
    expect(scan.previewBlockedFromRecorder).toBe(true)
    expect(scan.onlookerCanSeeTheScreen).toBe(true)
  })
})

describe('codeForm', () => {
  it('knows setup links and plain secret strings', () => {
    expect(codeForm({ kind: 'otp-setup', bytes: 100 }).known).toBe(true)
    expect(codeForm({ kind: 'secret-string', bytes: 100 }).known).toBe(true)
    expect(codeForm({ kind: 'unknown', bytes: 100 }).known).toBe(false)
  })

  it('shows an address as text and never fetches it', () => {
    const address = codeForm({ kind: 'address', bytes: 40 })
    expect(address.shownAsText).toBe(true)
    expect(address.fetched).toBe(false)
  })

  it('refuses a code over four kilobytes', () => {
    expect(SCAN_MAX_BYTES).toBe(4 * KB)
    expect(codeForm({ kind: 'secret-string', bytes: 4 * KB }).tooLarge).toBe(false)
    expect(codeForm({ kind: 'secret-string', bytes: 4 * KB + 1 }).tooLarge).toBe(true)
  })

  it('shows the kind and the issuer before saving and admits the issuer name is not proof', () => {
    const form = codeForm({ kind: 'otp-setup', bytes: 100 })
    expect(form.showsKindAndIssuerBeforeSaving).toBe(true)
    expect(form.issuerNameIsNotProof).toBe(true)
  })
})

describe('storeScanned', () => {
  it('saves a sealed item only while the vault is open', () => {
    expect(
      storeScanned({ vaultOpen: true, alreadyStored: false, askedAboutCopy: false }).saved,
    ).toBe(true)
    expect(
      storeScanned({ vaultOpen: false, alreadyStored: false, askedAboutCopy: false }).saved,
    ).toBe(false)
  })

  it('asks before it makes a copy of a secret it already holds', () => {
    const again = storeScanned({ vaultOpen: true, alreadyStored: true, askedAboutCopy: false })
    expect(again.asksBeforeCopy).toBe(true)
    expect(again.saved).toBe(false)
    expect(storeScanned({ vaultOpen: true, alreadyStored: true, askedAboutCopy: true }).saved).toBe(
      true,
    )
  })

  it('seals the secret and the title with a fresh nonce and a random id', () => {
    const stored = storeScanned({ vaultOpen: true, alreadyStored: false, askedAboutCopy: false })
    expect(stored.sealed).toBe(true)
    expect(stored.freshNonce).toBe(true)
    expect(stored.titleSealed).toBe(true)
    expect(stored.serverSeesRandomId).toBe(true)
  })
})

describe('fromScreenshot', () => {
  it('reads the image once and keeps none of it', () => {
    const picked = fromScreenshot({ codesInPicture: 1, libraryAllowsDelete: true })
    expect(picked.readsOnce).toBe(true)
    expect(picked.keepsTheImage).toBe(false)
    expect(picked.screenshotStaysInLibrary).toBe(true)
  })

  it('asks the person to delete the screenshot where the library allows it', () => {
    expect(
      fromScreenshot({ codesInPicture: 1, libraryAllowsDelete: true }).asksToDeleteTheScreenshot,
    ).toBe(true)
    expect(
      fromScreenshot({ codesInPicture: 1, libraryAllowsDelete: false }).asksToDeleteTheScreenshot,
    ).toBe(false)
  })

  it('asks which code when the picture holds several', () => {
    expect(fromScreenshot({ codesInPicture: 3, libraryAllowsDelete: true }).asksWhichCode).toBe(
      true,
    )
    expect(fromScreenshot({ codesInPicture: 1, libraryAllowsDelete: true }).asksWhichCode).toBe(
      false,
    )
  })
})

describe('showAgain', () => {
  it('needs a second unlock before the code appears', () => {
    expect(showAgain({ unlockedAgain: true }).shown).toBe(true)
    expect(showAgain({ unlockedAgain: false }).shown).toBe(false)
  })

  it('hides the code after thirty seconds and keeps it off the clipboard', () => {
    const shown = showAgain({ unlockedAgain: true })
    expect(SCAN_SHOW_SECONDS).toBe(30)
    expect(shown.hidesAfterSeconds).toBe(30)
    expect(shown.putOnClipboard).toBe(false)
  })

  it('blocks capture, logs the time on the device and admits a camera can photograph it', () => {
    const shown = showAgain({ unlockedAgain: true })
    expect(shown.captureBlocked).toBe(true)
    expect(shown.loggedOnDeviceWithTime).toBe(true)
    expect(shown.cameraCanPhotographIt).toBe(true)
  })
})

describe('usedCode', () => {
  it('marks a scanned code used and warns on a second scan', () => {
    const used = usedCode({ scannedBefore: true, itemDeleted: false })
    expect(used.markedUsed).toBe(true)
    expect(used.warnsOnSecondScan).toBe(true)
    expect(usedCode({ scannedBefore: false, itemDeleted: false }).markedUsed).toBe(false)
  })

  it('hashes the sealed bytes and keeps the first use to the person', () => {
    const used = usedCode({ scannedBefore: true, itemDeleted: false })
    expect(used.hashOfSealedBytes).toBe(true)
    expect(used.showsFirstUseToOthers).toBe(false)
  })

  it('removes the mark when the item is deleted and leaves the verdict to the issuer', () => {
    expect(usedCode({ scannedBefore: true, itemDeleted: true }).markRemovedOnDelete).toBe(true)
    expect(usedCode({ scannedBefore: true, itemDeleted: false }).issuerDecidesIfItStillWorks).toBe(
      true,
    )
  })
})

describe('sharedDevice', () => {
  it('refuses a save in guest mode and never starts the camera', () => {
    const guest = sharedDevice({ guestMode: true })
    expect(guest.warns).toBe(true)
    expect(guest.refuses).toBe(true)
    expect(guest.writes).toBe(false)
    expect(guest.startsTheCamera).toBe(false)
  })

  it('runs normally on a profile that is not a guest', () => {
    const own = sharedDevice({ guestMode: false })
    expect(own.refuses).toBe(false)
    expect(own.startsTheCamera).toBe(true)
  })

  it('gives a reason and an alternative and admits a device with no profile signal cannot be told apart', () => {
    const guest = sharedDevice({ guestMode: true })
    expect(guest.givesAReasonAndAnAlternative).toBe(true)
    expect(guest.canSaveLaterFromOwnProfile).toBe(true)
    expect(guest.noProfileSignalCannotBeToldApart).toBe(true)
  })
})

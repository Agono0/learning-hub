/**
 * A secret scanned from a code (spec 27.139, ENC-1308..1315).
 *
 * The camera reads a code in memory, the app checks the form before it keeps
 * anything, and the secret is sealed into the vault under the issuer's name.
 * No frame is written to disk, no scanned address is opened, and a shared
 * device in guest mode refuses the save. Nothing here reads a camera or
 * encrypts: callers supply the bytes, the form and the device state.
 */

export const SCAN_MAX_BYTES = 4 * 1024
export const SCAN_SHOW_SECONDS = 30

export const SCAN_LIMITS = [
  'aScanCannotHideTheScreenFromAnOnlooker',
  'aScanCannotProveWhoIssuedACode',
  'aScanCannotTakeBackAScreenshotInTheLibrary',
  'aScanCannotSeeIfTheIssuerStillAcceptsTheCode',
  'aScanCannotGuardAgainstACameraPointedAtTheShownCode',
  'aScanCannotWorkOnADeviceWithNoCamera',
] as const

export function scanLimits(): readonly string[] {
  return SCAN_LIMITS
}

/** ENC-1308: the scan stays in memory and stops at the first valid code. */
export function scanMemory(input: { codeRead: boolean }): {
  frameWrittenToDisk: false
  copiedToPhotoLibrary: false
  stopsAtFirstValidCode: true
  previewBlockedFromRecorder: true
  cameraStopped: boolean
  onlookerCanSeeTheScreen: true
} {
  return {
    frameWrittenToDisk: false,
    copiedToPhotoLibrary: false,
    stopsAtFirstValidCode: true,
    previewBlockedFromRecorder: true,
    cameraStopped: input.codeRead,
    onlookerCanSeeTheScreen: true,
  }
}

/** ENC-1309: the form is read before anything is stored, and an address is never opened. */
export function codeForm(input: {
  kind: 'otp-setup' | 'secret-string' | 'address' | 'unknown'
  bytes: number
}): {
  known: boolean
  shownAsText: boolean
  fetched: false
  tooLarge: boolean
  showsKindAndIssuerBeforeSaving: true
  issuerNameIsNotProof: true
} {
  const known = input.kind === 'otp-setup' || input.kind === 'secret-string'
  return {
    known,
    shownAsText: input.kind === 'address',
    fetched: false,
    tooLarge: input.bytes > SCAN_MAX_BYTES,
    showsKindAndIssuerBeforeSaving: true,
    issuerNameIsNotProof: true,
  }
}

/** ENC-1310: the secret and its title are sealed and the server sees a random id. */
export function storeScanned(input: {
  vaultOpen: boolean
  alreadyStored: boolean
  askedAboutCopy: boolean
}): {
  sealed: boolean
  freshNonce: true
  titleSealed: true
  serverSeesRandomId: true
  asksBeforeCopy: boolean
  saved: boolean
} {
  const needsAsk = input.alreadyStored && !input.askedAboutCopy
  return {
    sealed: input.vaultOpen && !needsAsk,
    freshNonce: true,
    titleSealed: true,
    serverSeesRandomId: true,
    asksBeforeCopy: needsAsk,
    saved: input.vaultOpen && !needsAsk,
  }
}

/** ENC-1311: an image the person picked is read once and not kept. */
export function fromScreenshot(input: { codesInPicture: number; libraryAllowsDelete: boolean }): {
  readsOnce: true
  keepsTheImage: false
  asksToDeleteTheScreenshot: boolean
  asksWhichCode: boolean
  screenshotStaysInLibrary: true
} {
  return {
    readsOnce: true,
    keepsTheImage: false,
    asksToDeleteTheScreenshot: input.libraryAllowsDelete,
    asksWhichCode: input.codesInPicture > 1,
    screenshotStaysInLibrary: true,
  }
}

/** ENC-1312: showing a code again needs an unlock, lasts thirty seconds and blocks copying. */
export function showAgain(input: { unlockedAgain: boolean }): {
  shown: boolean
  hidesAfterSeconds: number
  captureBlocked: boolean
  loggedOnDeviceWithTime: boolean
  putOnClipboard: false
  cameraCanPhotographIt: true
} {
  return {
    shown: input.unlockedAgain,
    hidesAfterSeconds: SCAN_SHOW_SECONDS,
    captureBlocked: input.unlockedAgain,
    loggedOnDeviceWithTime: input.unlockedAgain,
    putOnClipboard: false,
    cameraCanPhotographIt: true,
  }
}

/** ENC-1313: a used code is marked by a hash of the sealed bytes and warns on a second scan. */
export function usedCode(input: { scannedBefore: boolean; itemDeleted: boolean }): {
  markedUsed: boolean
  warnsOnSecondScan: boolean
  hashOfSealedBytes: true
  markRemovedOnDelete: boolean
  showsFirstUseToOthers: false
  issuerDecidesIfItStillWorks: true
} {
  return {
    markedUsed: input.scannedBefore,
    warnsOnSecondScan: input.scannedBefore,
    hashOfSealedBytes: true,
    markRemovedOnDelete: input.itemDeleted,
    showsFirstUseToOthers: false,
    issuerDecidesIfItStillWorks: true,
  }
}

/** ENC-1314: guest mode on a shared device refuses the scan before the camera starts. */
export function sharedDevice(input: { guestMode: boolean }): {
  warns: boolean
  refuses: boolean
  writes: boolean
  startsTheCamera: boolean
  givesAReasonAndAnAlternative: true
  canSaveLaterFromOwnProfile: true
  noProfileSignalCannotBeToldApart: true
} {
  return {
    warns: input.guestMode,
    refuses: input.guestMode,
    writes: false,
    startsTheCamera: !input.guestMode,
    givesAReasonAndAnAlternative: true,
    canSaveLaterFromOwnProfile: true,
    noProfileSignalCannotBeToldApart: true,
  }
}

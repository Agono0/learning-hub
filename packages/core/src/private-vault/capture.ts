/**
 * A photo or a scan taken straight into the vault (spec 27.28, ENC-1140..1147).
 *
 * The vault camera encrypts the frame before it is written, so no image file
 * reaches the platform photo library, and metadata that can identify a device
 * or a place is dropped at capture. Nothing here opens a camera or encodes an
 * image: callers supply page counts, clocks and flags.
 */

export const SCAN_EXPORT_CONFIRM = 'exportConfirm'

export const CAPTURE_LIMITS = [
  'aPhotoCannotHideWhatThePictureShows',
  'aPhotoCannotBeGoneFromRecentDeletes',
  'aPhotoCannotStopAScreenshot',
  'aPhotoCannotStopASavedCopy',
  'aPhotoCannotMakeTextRecognitionRight',
  'aPhotoCannotControlACloudBackupOfTheOriginal',
] as const

export function captureLimits(): readonly string[] {
  return CAPTURE_LIMITS
}

/** ENC-1140: the photo goes to the vault and not the camera roll. */
export function vaultCamera(input: { locked: boolean }): {
  canStart: boolean
  ownCameraView: true
  encryptedBeforeWrite: true
  reachesPhotoLibrary: false
  partialPlainFileOnFailure: false
  ownItemKey: true
  platformMayKeepPreview: true
} {
  return {
    canStart: !input.locked,
    ownCameraView: true,
    encryptedBeforeWrite: true,
    reachesPhotoLibrary: false,
    partialPlainFileOnFailure: false,
    ownItemKey: true,
    platformMayKeepPreview: true,
  }
}

/** ENC-1141: metadata removed on capture. */
export function captureMetadata(input: { keepLocationForThisPhoto: boolean; now: number }): {
  locationDropped: boolean
  orientationAppliedNotStored: true
  timeRoundedToMinute: number
  deviceStored: false
  pictureCanShowAPlace: true
} {
  const minute = 60 * 1000
  return {
    locationDropped: !input.keepLocationForThisPhoto,
    orientationAppliedNotStored: true,
    timeRoundedToMinute: Math.floor(input.now / minute) * minute,
    deviceStored: false,
    pictureCanShowAPlace: true,
  }
}

/** ENC-1142: a scan is one item with ordered pages, each its own blob. */
export function scan(input: { pages: number }): {
  pages: number
  oneItem: true
  eachPageOwnBlob: true
  orderPartOfItem: true
  decryptsOnlyWithItemKey: true
  edgeDetectionOnDevice: true
  pdfExportNeedsConfirm: string
} {
  return {
    pages: input.pages,
    oneItem: true,
    eachPageOwnBlob: true,
    orderPartOfItem: true,
    decryptsOnlyWithItemKey: true,
    edgeDetectionOnDevice: true,
    pdfExportNeedsConfirm: SCAN_EXPORT_CONFIRM,
  }
}

/** ENC-1143: text found in a photo is recognised on the device and off by default. */
export function captureText(input: { optedIn: boolean }): {
  recognises: boolean
  imageLeavesDevice: false
  ownMaskRule: true
  deletableWhileKeepingPhoto: true
  canBeWrong: true
} {
  return {
    recognises: input.optedIn,
    imageLeavesDevice: false,
    ownMaskRule: true,
    deletableWhileKeepingPhoto: true,
    canBeWrong: true,
  }
}

/** ENC-1144: the vault does not group photos by face. */
export function faceGrouping(): {
  modelRuns: false
  manualTagging: true
  tagsEncryptedWithItem: true
  workspaceCanEnable: false
  personStillVisibleInAPicture: true
} {
  return {
    modelRuns: false,
    manualTagging: true,
    tagsEncryptedWithItem: true,
    workspaceCanEnable: false,
    personStillVisibleInAPicture: true,
  }
}

/** ENC-1145: moving a photo in offers to delete the original and says what that does not do. */
export function moveInOriginal(input: { asked: boolean; deleted: boolean }): {
  writesCiphertext: true
  deletesWithoutAsking: false
  deleted: boolean
  explanation: {
    recentlyDeletedMayHoldIt: true
    cloudMayHaveACopy: true
    claimsItIsGone: false
  }
} {
  return {
    writesCiphertext: true,
    deletesWithoutAsking: false,
    deleted: input.asked && input.deleted,
    explanation: {
      recentlyDeletedMayHoldIt: true,
      cloudMayHaveACopy: true,
      claimsItIsGone: false,
    },
  }
}

/** ENC-1146: a photo is shared as a wrap and shown in the recipient's viewer. */
export function sharePhoto(input: { viewOnly: boolean; ended: boolean }): {
  shownInRecipientViewer: true
  savingNeedsConfirm: true
  writesToLibraryOnItsOwn: false
  viewOnly: boolean
  wrapRemovedOnEnd: boolean
  screenshotPossible: true
} {
  return {
    shownInRecipientViewer: true,
    savingNeedsConfirm: true,
    writesToLibraryOnItsOwn: false,
    viewOnly: input.viewOnly,
    wrapRemovedOnEnd: input.ended,
    screenshotPossible: true,
  }
}

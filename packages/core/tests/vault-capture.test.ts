import { describe, expect, it } from 'vitest'

import {
  CAPTURE_LIMITS,
  SCAN_EXPORT_CONFIRM,
  captureLimits,
  captureMetadata,
  captureText,
  faceGrouping,
  moveInOriginal,
  scan,
  sharePhoto,
  vaultCamera,
} from '../src/private-vault/capture'

const MIN = 60 * 1000

describe('the photo goes to the vault and not the camera roll', () => {
  it('encrypts before writing and never reaches the photo library', () => {
    const camera = vaultCamera({ locked: false })
    expect(camera.canStart).toBe(true)
    expect(camera.ownCameraView).toBe(true)
    expect(camera.encryptedBeforeWrite).toBe(true)
    expect(camera.reachesPhotoLibrary).toBe(false)
    expect(camera.partialPlainFileOnFailure).toBe(false)
    expect(camera.ownItemKey).toBe(true)
    expect(camera.platformMayKeepPreview).toBe(true)
  })

  it('cannot start while the vault is locked', () => {
    expect(vaultCamera({ locked: true }).canStart).toBe(false)
  })
})

describe('metadata removed on capture', () => {
  it('drops location, applies orientation and rounds the time to the minute', () => {
    const meta = captureMetadata({ keepLocationForThisPhoto: false, now: 3 * MIN + 20_000 })
    expect(meta.locationDropped).toBe(true)
    expect(meta.orientationAppliedNotStored).toBe(true)
    expect(meta.timeRoundedToMinute).toBe(3 * MIN)
    expect(meta.deviceStored).toBe(false)
    expect(meta.pictureCanShowAPlace).toBe(true)
  })

  it('keeps location for one photo when the person asks', () => {
    expect(captureMetadata({ keepLocationForThisPhoto: true, now: 0 }).locationDropped).toBe(false)
  })
})

describe('documents scanned into the vault', () => {
  it('stores one item with ordered page blobs under the item key', () => {
    const pages = scan({ pages: 4 })
    expect(pages.oneItem).toBe(true)
    expect(pages.eachPageOwnBlob).toBe(true)
    expect(pages.orderPartOfItem).toBe(true)
    expect(pages.decryptsOnlyWithItemKey).toBe(true)
    expect(pages.edgeDetectionOnDevice).toBe(true)
    expect(pages.pdfExportNeedsConfirm).toBe(SCAN_EXPORT_CONFIRM)
  })
})

describe('text found in a photo', () => {
  it('recognises only when opted in, on the device, and can be wrong', () => {
    expect(captureText({ optedIn: false }).recognises).toBe(false)
    const on = captureText({ optedIn: true })
    expect(on.recognises).toBe(true)
    expect(on.imageLeavesDevice).toBe(false)
    expect(on.ownMaskRule).toBe(true)
    expect(on.deletableWhileKeepingPhoto).toBe(true)
    expect(on.canBeWrong).toBe(true)
  })
})

describe('faces and people', () => {
  it('runs no face model and cannot be enabled by a workspace', () => {
    expect(faceGrouping()).toEqual({
      modelRuns: false,
      manualTagging: true,
      tagsEncryptedWithItem: true,
      workspaceCanEnable: false,
      personStillVisibleInAPicture: true,
    })
  })
})

describe('deleting the original', () => {
  it('never deletes without the ask and never claims the original is gone', () => {
    const notAsked = moveInOriginal({ asked: false, deleted: true })
    expect(notAsked.deletesWithoutAsking).toBe(false)
    expect(notAsked.deleted).toBe(false)
    expect(notAsked.writesCiphertext).toBe(true)
    expect(notAsked.explanation).toEqual({
      recentlyDeletedMayHoldIt: true,
      cloudMayHaveACopy: true,
      claimsItIsGone: false,
    })
    expect(moveInOriginal({ asked: true, deleted: true }).deleted).toBe(true)
  })
})

describe('sharing a photo', () => {
  it('shows it in the recipient viewer and never writes to their library on its own', () => {
    const share = sharePhoto({ viewOnly: true, ended: false })
    expect(share.shownInRecipientViewer).toBe(true)
    expect(share.savingNeedsConfirm).toBe(true)
    expect(share.writesToLibraryOnItsOwn).toBe(false)
    expect(share.viewOnly).toBe(true)
    expect(share.screenshotPossible).toBe(true)
    expect(share.wrapRemovedOnEnd).toBe(false)
  })

  it('removes the wrap when the share ends', () => {
    expect(sharePhoto({ viewOnly: false, ended: true }).wrapRemovedOnEnd).toBe(true)
  })
})

describe('what a photo cannot promise', () => {
  it('states six limits', () => {
    expect(CAPTURE_LIMITS).toHaveLength(6)
    expect(captureLimits()).toEqual([...CAPTURE_LIMITS])
    expect(CAPTURE_LIMITS).toContain('aPhotoCannotHideWhatThePictureShows')
    expect(CAPTURE_LIMITS).toContain('aPhotoCannotControlACloudBackupOfTheOriginal')
  })
})

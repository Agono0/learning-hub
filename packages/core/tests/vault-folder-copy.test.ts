import { describe, expect, it } from 'vitest'
import {
  FOLDER_COPY_LIMITS,
  FOLDER_FILE_NAME_LENGTH,
  MISSING_FILE_READS,
  deletedFolder,
  fileName,
  findTheFile,
  folderCopyLimits,
  oldVersions,
  publicFolder,
  secondFolder,
  twoDevicesWriting,
  vaultFile,
  whatTheServiceSees,
} from '../src/private-vault'

describe('folder copy limits', () => {
  it('states the six things a folder copy cannot promise', () => {
    expect(folderCopyLimits()).toEqual(FOLDER_COPY_LIMITS)
    expect(FOLDER_COPY_LIMITS.length).toBe(6)
    expect(FOLDER_FILE_NAME_LENGTH).toBe(12)
  })
})

describe('vaultFile', () => {
  it('keeps a header of version and id and names no item', () => {
    const file = vaultFile()
    expect(file.headerFields).toEqual(['formatVersion', 'vaultId'])
    expect(file.namesAnItemInTheHeader).toBe(false)
    expect(file.writesASecondIndexFile).toBe(false)
    expect(file.revealsTheSize).toBe(true)
  })
})

describe('fileName', () => {
  it('uses a random name and finds a renamed file by its content', () => {
    const renamed = fileName({ renamed: true })
    expect(renamed.defaultLength).toBe(FOLDER_FILE_NAME_LENGTH)
    expect(renamed.derivedFromTheWorkspace).toBe(false)
    expect(renamed.foundByContent).toBe(true)
    expect(renamed.suggestsKeepingTheExtension).toBe(true)
    expect(renamed.offersAWorkspaceNameInTheFileName).toBe(false)
  })
})

describe('findTheFile', () => {
  it('offers a matching id and sends another vault to its own key', () => {
    const mine = findTheFile({ headerVaultId: 'v1', vaultId: 'v1' })
    expect(mine.offered).toBe(true)
    expect(mine.needsItsOwnKey).toBe(false)
    expect(mine.readsOnlyHeaders).toBe(true)
    expect(mine.unreadableHeaderIsDeleted).toBe(false)
    const other = findTheFile({ headerVaultId: 'v2', vaultId: 'v1' })
    expect(other.offered).toBe(false)
    expect(other.needsItsOwnKey).toBe(true)
  })
})

describe('twoDevicesWriting', () => {
  it('stops a write on a changed version and keeps both', () => {
    const conflict = twoDevicesWriting({ versionChanged: true })
    expect(conflict.checksTheVersionBeforeSaving).toBe(true)
    expect(conflict.stopsTheWrite).toBe(true)
    expect(conflict.keepsBoth).toBe(true)
    expect(conflict.mergesAutomatically).toBe(false)
    expect(conflict.narrowsTheWindowWithoutClosingIt).toBe(true)
    expect(twoDevicesWriting({ versionChanged: false }).stopsTheWrite).toBe(false)
  })
})

describe('oldVersions', () => {
  it('admits an old version opens with the old key', () => {
    expect(oldVersions({ keyRotated: false }).anOldVersionOpensWithTheOldKey).toBe(true)
    const rotated = oldVersions({ keyRotated: true })
    expect(rotated.anOldVersionOpensWithTheOldKey).toBe(false)
    expect(rotated.helpNamesThePossibility).toBe(true)
    expect(rotated.offersToDeleteThem).toBe(false)
    expect(rotated.warnsPerRotation).toBe(false)
  })
})

describe('whatTheServiceSees', () => {
  it('lists five visible facts and no item names', () => {
    const seen = whatTheServiceSees()
    expect(seen.visible.length).toBe(5)
    expect(seen.visible).toContain('folderOwner')
    expect(seen.visibleItemNames).toBe(false)
    expect(seen.visibleItemText).toBe(false)
    expect(seen.controlsItsOwnLogs).toBe(false)
    expect(seen.claimsItCannotCorrelateThePerson).toBe(false)
  })
})

describe('publicFolder', () => {
  it('stands on the key when a folder is made public', () => {
    const stranger = publicFolder({ hasTheKey: false })
    expect(stranger.seesTheSharingState).toBe(false)
    expect(stranger.theFileIsCiphertext).toBe(true)
    expect(stranger.opensWithoutTheKey).toBe(false)
    expect(stranger.opens).toBe(false)
    expect(publicFolder({ hasTheKey: true }).opens).toBe(true)
    expect(publicFolder({ hasTheKey: true }).suggestsAPrivateFolder).toBe(true)
  })
})

describe('deletedFolder', () => {
  it('reports only after two reads and keeps the local vault', () => {
    expect(deletedFolder({ readsWithoutTheFile: 1 }).reported).toBe(false)
    const reported = deletedFolder({ readsWithoutTheFile: MISSING_FILE_READS })
    expect(reported.reported).toBe(true)
    expect(reported.keepsTheLocalVault).toBe(true)
    expect(reported.offersANewFile).toBe(true)
    expect(reported.treatsOneFailedReadAsADeletion).toBe(false)
    expect(reported.readsNeededToReport).toBe(MISSING_FILE_READS)
  })
})

describe('secondFolder', () => {
  it('writes both and reads the higher version', () => {
    const differing = secondFolder({ firstVersion: 3, secondVersion: 5 })
    expect(differing.writesToBoth).toBe(true)
    expect(differing.aFailureOnOneStopsTheOther).toBe(false)
    expect(differing.readsTheHigherVersion).toBe(true)
    expect(differing.choosesTheFirstOnATie).toBe(false)
    expect(differing.removalDeletesItsFile).toBe(false)
  })

  it('reads the first folder on a tie', () => {
    const tie = secondFolder({ firstVersion: 4, secondVersion: 4 })
    expect(tie.readsTheHigherVersion).toBe(false)
    expect(tie.choosesTheFirstOnATie).toBe(true)
  })
})

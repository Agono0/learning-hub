/**
 * A vault file in someone else's folder (spec 27.88, ENC-870..879).
 *
 * The file is the encrypted payload and a small plain header carrying a format
 * version and a random vault id. The service sees the file name, its size and when
 * it changes, and nothing that names an item.
 */

export const FOLDER_COPY_LIMITS = [
  'cannotHideTheFilesExistenceSizeOrChangeTimes',
  'cannotReachTheServicesOldVersionsLogsOrRetention',
  'cannotStopAServiceSyncingAStaleFileOverANewerOne',
  'cannotSeeWhetherTheFolderIsSharedPublicly',
  'cannotRestoreAKeyThatWasLost',
  'cannotPromiseADeletedFileComesBack',
] as const

export const FOLDER_FILE_NAME_LENGTH = 12
export const MISSING_FILE_READS = 2

export function folderCopyLimits(): readonly string[] {
  return FOLDER_COPY_LIMITS
}

/** ENC-870: the vault file is opaque to the folder service. */
export function vaultFile(): {
  headerFields: readonly string[]
  namesAnItemInTheHeader: false
  writesASecondIndexFile: false
  revealsTheSize: true
} {
  return {
    headerFields: ['formatVersion', 'vaultId'],
    namesAnItemInTheHeader: false,
    writesASecondIndexFile: false,
    revealsTheSize: true,
  }
}

/** ENC-871: a file name that names nothing. */
export function fileName(input: { renamed: boolean }): {
  defaultLength: number
  derivedFromTheWorkspace: false
  foundByContent: boolean
  suggestsKeepingTheExtension: true
  offersAWorkspaceNameInTheFileName: false
} {
  return {
    defaultLength: FOLDER_FILE_NAME_LENGTH,
    derivedFromTheWorkspace: false,
    foundByContent: input.renamed,
    suggestsKeepingTheExtension: true,
    offersAWorkspaceNameInTheFileName: false,
  }
}

/** ENC-872: finding the vault file in a folder. */
export function findTheFile(input: { headerVaultId: string; vaultId: string }): {
  readsOnlyHeaders: true
  offered: boolean
  needsItsOwnKey: boolean
  unreadableHeaderIsDeleted: false
} {
  const same = input.headerVaultId === input.vaultId
  return {
    readsOnlyHeaders: true,
    offered: same,
    needsItsOwnKey: !same,
    unreadableHeaderIsDeleted: false,
  }
}

/** ENC-873: two devices writing the same file. */
export function twoDevicesWriting(input: { versionChanged: boolean }): {
  checksTheVersionBeforeSaving: true
  stopsTheWrite: boolean
  keepsBoth: boolean
  mergesAutomatically: false
  narrowsTheWindowWithoutClosingIt: true
} {
  return {
    checksTheVersionBeforeSaving: true,
    stopsTheWrite: input.versionChanged,
    keepsBoth: input.versionChanged,
    mergesAutomatically: false,
    narrowsTheWindowWithoutClosingIt: true,
  }
}

/** ENC-874: a folder service that keeps versions. */
export function oldVersions(input: { keyRotated: boolean }): {
  helpNamesThePossibility: true
  anOldVersionOpensWithTheOldKey: boolean
  offersToDeleteThem: false
  warnsPerRotation: false
} {
  return {
    helpNamesThePossibility: true,
    anOldVersionOpensWithTheOldKey: !input.keyRotated,
    offersToDeleteThem: false,
    warnsPerRotation: false,
  }
}

/** ENC-875: what the folder service can learn. */
export function whatTheServiceSees(): {
  visible: readonly string[]
  visibleItemNames: false
  visibleItemText: false
  controlsItsOwnLogs: false
  claimsItCannotCorrelateThePerson: false
} {
  return {
    visible: ['fileName', 'fileSize', 'changeTimes', 'folderOwner', 'reachingDevices'],
    visibleItemNames: false,
    visibleItemText: false,
    controlsItsOwnLogs: false,
    claimsItCannotCorrelateThePerson: false,
  }
}

/** ENC-876: a folder that becomes public. */
export function publicFolder(input: { hasTheKey: boolean }): {
  seesTheSharingState: false
  theFileIsCiphertext: true
  opensWithoutTheKey: false
  opens: boolean
  suggestsAPrivateFolder: true
} {
  return {
    seesTheSharingState: false,
    theFileIsCiphertext: true,
    opensWithoutTheKey: false,
    opens: input.hasTheKey,
    suggestsAPrivateFolder: true,
  }
}

/** ENC-877: a folder that is deleted. */
export function deletedFolder(input: { readsWithoutTheFile: number }): {
  reported: boolean
  keepsTheLocalVault: true
  offersANewFile: true
  treatsOneFailedReadAsADeletion: false
  readsNeededToReport: number
} {
  return {
    reported: input.readsWithoutTheFile >= MISSING_FILE_READS,
    keepsTheLocalVault: true,
    offersANewFile: true,
    treatsOneFailedReadAsADeletion: false,
    readsNeededToReport: MISSING_FILE_READS,
  }
}

/** ENC-878: a second folder as a copy. */
export function secondFolder(input: { firstVersion: number; secondVersion: number }): {
  writesToBoth: true
  aFailureOnOneStopsTheOther: false
  readsTheHigherVersion: boolean
  choosesTheFirstOnATie: boolean
  removalDeletesItsFile: false
} {
  return {
    writesToBoth: true,
    aFailureOnOneStopsTheOther: false,
    readsTheHigherVersion: input.firstVersion !== input.secondVersion,
    choosesTheFirstOnATie: input.firstVersion === input.secondVersion,
    removalDeletesItsFile: false,
  }
}

/**
 * Two people editing one encrypted item offline (spec 27.76, ENC-750..759).
 *
 * Every edit carries the version it was based on. A divergent edit keeps both
 * versions and a person chooses, because merging would need the plaintext the
 * vault does not decrypt for that purpose.
 */

export const CONFLICT_LIMITS = [
  'cannotMergeTwoVersionsOfANoteOrAFile',
  'cannotTellWhichVersionIsCorrect',
  'cannotStopAConflictBeingIgnoredForMonths',
  'cannotKeepAConflictOffAnItemUnderAHold',
  'cannotHideTheTwoAuthorsFromEachOther',
  'cannotPreventStorageGrowthFromBranchesAndCopies',
] as const

export const CHAIN_COMPACT_DAYS = 90
export const OLD_BRANCH_DAYS = 30
export const LONG_OFFLINE_DAYS = 90
export const CONFLICT_NOTICE_DAYS = 30

export function conflictLimits(): readonly string[] {
  return CONFLICT_LIMITS
}

/** ENC-750: each edit carries a version it was based on. */
export function basedOnAVersion(input: { baseVersion: number; currentVersion: number }): {
  appliesDirectly: boolean
  divergent: boolean
  baseIsInsideTheSignedPayload: true
  keepsAChain: true
  compactsAfterDays: number
} {
  const divergent = input.baseVersion < input.currentVersion
  return {
    appliesDirectly: !divergent,
    divergent,
    baseIsInsideTheSignedPayload: true,
    keepsAChain: true,
    compactsAfterDays: CHAIN_COMPACT_DAYS,
  }
}

/** ENC-751: a divergent edit is not merged automatically. */
export function divergentEdit(): {
  keepsBothVersions: true
  attemptsATextMerge: false
  marksTheItemAsNeedingAChoice: true
  recordsThePick: true
  keepsTheBranchReadable: true
  aQuickPickCanLoseWork: true
} {
  return {
    keepsBothVersions: true,
    attemptsATextMerge: false,
    marksTheItemAsNeedingAChoice: true,
    recordsThePick: true,
    keepsTheBranchReadable: true,
    aQuickPickCanLoseWork: true,
  }
}

/** ENC-752: a conflict on a file rather than a note. */
export function fileConflict(input: { chosen: boolean }): {
  mergeAttempted: false
  bothDownloadable: boolean
  showsBothSizesAndTimes: true
  keepsBothChunkManifests: true
  reEncryptsForTheChoice: false
  branchNameGetsASuffix: boolean
} {
  return {
    mergeAttempted: false,
    bothDownloadable: !input.chosen,
    showsBothSizesAndTimes: true,
    keepsBothChunkManifests: true,
    reEncryptsForTheChoice: false,
    branchNameGetsASuffix: input.chosen,
  }
}

/** ENC-753: a conflict the person never sees. */
export function unseenConflict(input: { ageDays: number; folderDeleted: boolean }): {
  markedInTheList: boolean
  countedForAdmins: true
  notifiesTheOwnerOnceAtDays: number
  clearsOnDismissal: false
  removedWithADeletedFolder: boolean
  keepsBothVersions: true
} {
  return {
    markedInTheList: !input.folderDeleted,
    countedForAdmins: true,
    notifiesTheOwnerOnceAtDays: CONFLICT_NOTICE_DAYS,
    clearsOnDismissal: false,
    removedWithADeletedFolder: input.folderDeleted,
    keepsBothVersions: true,
  }
}

/** ENC-754: a conflict copy instead of a conflict. */
export function conflictCopy(input: { copied: boolean }): {
  newItemHasANewId: boolean
  inheritsTheOriginalShares: false
  endsTheConflict: boolean
  recordedWithALink: boolean
  nameSuffixIsEditable: true
  doublesTheStorage: boolean
  canDriftFromTheOriginal: boolean
} {
  return {
    newItemHasANewId: input.copied,
    inheritsTheOriginalShares: false,
    endsTheConflict: input.copied,
    recordedWithALink: input.copied,
    nameSuffixIsEditable: true,
    doublesTheStorage: input.copied,
    canDriftFromTheOriginal: input.copied,
  }
}

/** ENC-755: a conflict on an item that is under a hold. */
export function conflictUnderAHold(input: { holdReleased: boolean }): {
  editingAllowed: true
  pickRemovesTheBranch: boolean
  branchMarkedHeld: boolean
  copyAllowed: true
  accumulationAccepted: true
} {
  return {
    editingAllowed: true,
    pickRemovesTheBranch: input.holdReleased,
    branchMarkedHeld: !input.holdReleased,
    copyAllowed: true,
    accumulationAccepted: true,
  }
}

/** ENC-756: a conflict between a person and a bot. */
export function personAndBot(input: { actor: 'person' | 'bot' }): {
  showsTheBotAndItsCreator: boolean
  botCanResolve: boolean
  refusesTheBotsNextWriteUntilResolved: boolean
  tellsTheBotsCreatorOnce: boolean
} {
  const bot = input.actor === 'bot'
  return {
    showsTheBotAndItsCreator: bot,
    botCanResolve: false,
    refusesTheBotsNextWriteUntilResolved: bot,
    tellsTheBotsCreatorOnce: bot,
  }
}

/** ENC-757: a conflict after a long time offline. */
export function longAbsence(input: { branchAgeDays: number; offlineDays: number }): {
  showsTheAgeInDays: true
  showsTheOldBranchLine: boolean
  reviewsItemsBeforeSyncing: boolean
  compactionRemovesABranch: false
  oldBranchDays: number
} {
  return {
    showsTheAgeInDays: true,
    showsTheOldBranchLine: input.branchAgeDays > OLD_BRANCH_DAYS,
    reviewsItemsBeforeSyncing: input.offlineDays > LONG_OFFLINE_DAYS,
    compactionRemovesABranch: false,
    oldBranchDays: OLD_BRANCH_DAYS,
  }
}

/** ENC-758: a conflict on an item with a name that changed. */
export function nameAndBodyConflict(input: { chosen: 'name' | 'body' }): {
  reportedAsTwoLines: true
  choosingTheBodyChoosesTheName: boolean
  choosingTheNameUpdatesTheIndex: boolean
  keepsTheBranchNameIndexValue: true
  exportSuffixCarriesTheBranchName: true
} {
  return {
    reportedAsTwoLines: true,
    choosingTheBodyChoosesTheName: false,
    choosingTheNameUpdatesTheIndex: input.chosen === 'name',
    keepsTheBranchNameIndexValue: true,
    exportSuffixCarriesTheBranchName: true,
  }
}

/**
 * A secret that can be read once (spec 27.55, ENC-540..549).
 *
 * A one time secret is a normal encrypted item with a read limit in its header
 * and a key that travels in a link fragment rather than in the workspace. The
 * count lives on the service so a device cannot reset it by staying offline.
 * These functions take the counts, expiries and link state as input and state
 * what happens; no key material and no secret text passes through them.
 */

export const ONE_TIME_SECRET_LIMITS = [
  'cannotStopAReaderCopyingTheSecret',
  'cannotTellTheCreatorWhoReadIt',
  'cannotStopAReaderForwardingTheLinkBeforeTheFirstRead',
  'cannotBeRecoveredIfTheLinkIsLost',
  'cannotBeCreatedOffline',
  'cannotProtectAgainstACompromisedReadingDevice',
] as const

export const READ_LIMIT_CHOICES = [1, 3, 'unlimited'] as const
export const EXPIRY_CHOICES_HOURS = [1, 24, 168] as const

export function oneTimeSecretLimits(): readonly string[] {
  return ONE_TIME_SECRET_LIMITS
}

/** ENC-540: an item with a read limit and no search surface. */
export function oneTimeSecret(input: { readLimit: number | 'unlimited'; named: boolean }): {
  ownItemKey: true
  readLimitStoredInTheHeader: true
  readLimitChoices: readonly (number | string)[]
  searchable: false
  appearsInASnippet: false
  listedByTitle: boolean
  placeholderName: boolean
  shareableWithAGroup: false
  countedOnTheService: true
} {
  return {
    ownItemKey: true,
    readLimitStoredInTheHeader: true,
    readLimitChoices: READ_LIMIT_CHOICES,
    searchable: false,
    appearsInASnippet: false,
    listedByTitle: input.named,
    placeholderName: !input.named,
    shareableWithAGroup: false,
    countedOnTheService: true,
  }
}

/** ENC-541: one link, shown once, with an expiry chosen at creation. */
export function secretLink(input: { expiryHours: number; revoked: boolean }): {
  fragmentNeverSentToTheService: true
  fragmentHoldsTheWrappedKey: true
  shownOnce: true
  copyActionOffered: true
  storedInHistoryActivityOrAudit: false
  revoked: boolean
  fragmentUselessAfterRevocation: boolean
  expiryHours: number
  expiryChoices: readonly number[]
  readCountAndExpiryOnOneScreen: true
} {
  return {
    fragmentNeverSentToTheService: true,
    fragmentHoldsTheWrappedKey: true,
    shownOnce: true,
    copyActionOffered: true,
    storedInHistoryActivityOrAudit: false,
    revoked: input.revoked,
    fragmentUselessAfterRevocation: input.revoked,
    expiryHours: input.expiryHours,
    expiryChoices: EXPIRY_CHOICES_HOURS,
    readCountAndExpiryOnOneScreen: true,
  }
}

/** ENC-542: the first open warns, counts, then decrypts. */
export function firstOpenSecret(input: {
  readsUsed: number
  readLimit: number | 'unlimited'
  buttonPressed: boolean
}): {
  showsAButtonNotTheSecret: boolean
  buttonSaysTheReadIsCounted: true
  countIncrementedBeforeDecryption: true
  incrementAndKeyFetchInOneRequest: true
  consumesARead: boolean
  readsRemaining: number | 'unlimited'
  secretSurvivesAReload: false
} {
  const consumed = input.buttonPressed
  const remaining =
    input.readLimit === 'unlimited'
      ? 'unlimited'
      : Math.max(0, input.readLimit - input.readsUsed - (consumed ? 1 : 0))
  return {
    showsAButtonNotTheSecret: !consumed,
    buttonSaysTheReadIsCounted: true,
    countIncrementedBeforeDecryption: true,
    incrementAndKeyFetchInOneRequest: true,
    consumesARead: consumed,
    readsRemaining: remaining,
    secretSurvivesAReload: false,
  }
}

/** ENC-543: no account, and no reader identity recorded. */
export function secretReaderWithoutAccount(): {
  accountRequired: false
  recordsTheReadTimeAndCount: true
  recordsAReaderIdentity: false
  creatorSeesTheTimeNotTheName: true
  sameBehaviourForEveryone: true
  linkedToASignedInReadersAccount: false
} {
  return {
    accountRequired: false,
    recordsTheReadTimeAndCount: true,
    recordsAReaderIdentity: false,
    creatorSeesTheTimeNotTheName: true,
    sameBehaviourForEveryone: true,
    linkedToASignedInReadersAccount: false,
  }
}

/** ENC-544: expiry deletes rather than locks. */
export function secretExpiry(input: { hoursUntilExpiry: number; read: boolean }): {
  expiryIsAbsolute: true
  checkedOnEveryRead: true
  expired: boolean
  wrappedKeyDeletedOnExpiry: true
  keepsContentAfterExpiry: false
  deletionJobWithinMinutes: number
  extensionOffered: false
  noticeCarriesTheReadCount: true
  readRefused: boolean
} {
  const expired = input.hoursUntilExpiry <= 0
  return {
    expiryIsAbsolute: true,
    checkedOnEveryRead: true,
    expired,
    wrappedKeyDeletedOnExpiry: true,
    keepsContentAfterExpiry: false,
    deletionJobWithinMinutes: 5,
    extensionOffered: false,
    noticeCarriesTheReadCount: true,
    readRefused: expired && input.read,
  }
}

/** ENC-545: the creator loses access too, which is the point. */
export function creatorViewAfterRead(input: {
  readsUsed: number
  readLimit: number | 'unlimited'
  isWorkspaceAdmin: boolean
}): {
  showsReadCountLastReadTimeAndExpiry: true
  creatorRefused: boolean
  refusalMatchesTheReadersRefusal: true
  canDeleteAtAnyTime: true
  canRecreateWithoutRetyping: false
  adminCanReadTheSecret: false
  adminReadRefused: boolean
} {
  const refused = input.readLimit !== 'unlimited' && input.readsUsed >= input.readLimit
  return {
    showsReadCountLastReadTimeAndExpiry: true,
    creatorRefused: refused,
    refusalMatchesTheReadersRefusal: true,
    canDeleteAtAnyTime: true,
    canRecreateWithoutRetyping: false,
    adminCanReadTheSecret: false,
    adminReadRefused: input.isWorkspaceAdmin,
  }
}

/** ENC-546: creation needs the vault, reading does not. */
export function secretAcrossDevices(input: { vaultUnlocked: boolean; serviceReachable: boolean }): {
  creationNeedsAnUnlockedVault: true
  readingNeedsNoUnlock: true
  deviceKeepsTheFragmentAfterTheScreenCloses: false
  canCreateOffline: false
  linkShown: boolean
  readerNeedsVaultSupport: false
} {
  return {
    creationNeedsAnUnlockedVault: true,
    readingNeedsNoUnlock: true,
    deviceKeepsTheFragmentAfterTheScreenCloses: false,
    canCreateOffline: false,
    linkShown: input.vaultUnlocked && input.serviceReachable,
    readerNeedsVaultSupport: false,
  }
}

/** ENC-547: archiving does not extend a secret, deleting the workspace removes it. */
export function secretInArchivedWorkspace(input: {
  workspaceArchived: boolean
  expired: boolean
}): {
  keptUntilExpiryOnly: boolean
  restored: boolean
  deletedWithTheWorkspace: boolean
  deletionRecordCarriesTheCountOnly: true
  archiveScreenStatesTheExpiry: true
  legalHoldPreventsDeletion: true
} {
  return {
    keptUntilExpiryOnly: input.workspaceArchived,
    restored: input.workspaceArchived && !input.expired,
    deletedWithTheWorkspace: !input.workspaceArchived,
    deletionRecordCarriesTheCountOnly: true,
    archiveScreenStatesTheExpiry: true,
    legalHoldPreventsDeletion: true,
  }
}

/** ENC-548: the audit rows, counts only, never the link. */
export function secretAuditRow(input: { event: 'created' | 'read' | 'expired' | 'deleted' }): {
  row: string
  recordsTheActor: boolean
  recordsTheCount: boolean
  recordsTheExpiry: boolean
  recordsTheFragment: false
  recordsTheSecretText: false
  recordsThePlaceholderName: false
  visibleWithoutTheItemTitle: true
} {
  return {
    row: input.event,
    recordsTheActor: input.event === 'created',
    recordsTheCount: input.event !== 'created',
    recordsTheExpiry: input.event === 'created',
    recordsTheFragment: false,
    recordsTheSecretText: false,
    recordsThePlaceholderName: false,
    visibleWithoutTheItemTitle: true,
  }
}

/**
 * A secret a group of people share (spec 27.95, ENC-940..949).
 *
 * A group secret is one item whose value is wrapped once per member, so each
 * member opens it with their own key and no shared passphrase exists. Removing a
 * member rotates the value, and a rotation in the vault is only half the work.
 */

export const GROUP_SECRET_LIMITS = [
  'cannotRecallAValueAMemberSawOrCopied',
  'cannotChangeTheCredentialAtItsOwnService',
  'cannotKeepAMemberFromUsingTheValueOutsideTheVault',
  'cannotOpenForAMemberWhoseKeyVersionIsStale',
  'cannotRotateOnAScheduleWithoutAPerson',
  'cannotKeepTheItemNameFromTheFoldersReaders',
] as const

export const GROUP_SECRET_ROTATION_DAYS = 90

export function groupSecretLimits(): readonly string[] {
  return GROUP_SECRET_LIMITS
}

/** ENC-940: a group secret is one item with a member list. */
export function groupSecret(input: { members: number }): {
  wraps: number
  sharedPassphrase: false
  theMemberListIsTheAudience: true
  aMemberCanOpenAnotherMembersCopy: false
  showsWhoIsInTheAudience: true
} {
  return {
    wraps: input.members,
    sharedPassphrase: false,
    theMemberListIsTheAudience: true,
    aMemberCanOpenAnotherMembersCopy: false,
    showsWhoIsInTheAudience: true,
  }
}

/** ENC-941: who can add a member to a group secret. */
export function addAMember(input: { hasManageGrant: boolean }): {
  allowed: boolean
  reEncryptsTheValue: false
  writesOneWrapRow: true
  opensAtTheNextSync: boolean
  recordedOnTheItem: boolean
} {
  return {
    allowed: input.hasManageGrant,
    reEncryptsTheValue: false,
    writesOneWrapRow: true,
    opensAtTheNextSync: input.hasManageGrant,
    recordedOnTheItem: input.hasManageGrant,
  }
}

/** ENC-942: a member whose key changes. */
export function memberKeyChanged(input: { wrapKeyVersion: number; memberKeyVersion: number }): {
  stale: boolean
  rewrapsAtTheNextUnlock: boolean
  needsTheManageGrant: boolean
  locksThePersonOutUntilThen: boolean
} {
  const stale = input.wrapKeyVersion !== input.memberKeyVersion
  return {
    stale,
    rewrapsAtTheNextUnlock: stale,
    needsTheManageGrant: stale,
    locksThePersonOutUntilThen: stale,
  }
}

/** ENC-943: removing a member rotates the value. */
export function removeAMember(input: { staleKeyMembers: number }): {
  deletesTheWrap: true
  reEncryptsUnderANewKey: true
  keepsTheOldValue: false
  needsEveryMemberOnline: false
  namesTheStaleMembers: boolean
  saysTheValueCannotBeRecalled: true
} {
  return {
    deletesTheWrap: true,
    reEncryptsUnderANewKey: true,
    keepsTheOldValue: false,
    needsEveryMemberOnline: false,
    namesTheStaleMembers: input.staleKeyMembers > 0,
    saysTheValueCannotBeRecalled: true,
  }
}

/** ENC-944: a group secret that nobody rotates. */
export function rotationAge(input: { daysSinceRotation: number }): {
  reminderShown: boolean
  reminderDays: number
  rotatesOnItsOwn: false
  namesWhoCanRotate: true
  shownOnOpen: true
} {
  return {
    reminderShown: input.daysSinceRotation >= GROUP_SECRET_ROTATION_DAYS,
    reminderDays: GROUP_SECRET_ROTATION_DAYS,
    rotatesOnItsOwn: false,
    namesWhoCanRotate: true,
    shownOnOpen: true,
  }
}

/** ENC-945: a group secret with one member. */
export function oneMember(): {
  opens: true
  suggestsAPlainItem: true
  refusesRemovingTheLastMember: true
  remedyIsDeletingTheItem: true
  suggestsOnce: true
} {
  return {
    opens: true,
    suggestsAPlainItem: true,
    refusesRemovingTheLastMember: true,
    remedyIsDeletingTheItem: true,
    suggestsOnce: true,
  }
}

/** ENC-946: a group secret in a folder. */
export function groupSecretInAFolder(input: { folderReader: boolean }): {
  inheritsTheFoldersAudience: false
  seesTheName: true
  opensTheValue: boolean
  theFolderAdminCanAddAMember: false
  movingBetweenFoldersChangesTheMembers: false
} {
  return {
    inheritsTheFoldersAudience: false,
    seesTheName: true,
    opensTheValue: false,
    theFolderAdminCanAddAMember: false,
    movingBetweenFoldersChangesTheMembers: false,
  }
}

/** ENC-947: a group secret whose value a person reveals. */
export function revealRecord(input: { memberRevealed: boolean }): {
  recordsThePersonAndTheTime: true
  recordsTheValue: false
  visibleToTheMembers: boolean
  removedWithTheItem: true
  survivesAMembersRemoval: true
} {
  return {
    recordsThePersonAndTheTime: true,
    recordsTheValue: false,
    visibleToTheMembers: input.memberRevealed,
    removedWithTheItem: true,
    survivesAMembersRemoval: true,
  }
}

/** ENC-948: a group secret that a member leaves the workspace. */
export function memberLeaves(input: { wasTheOnlyManager: boolean }): {
  deletesTheWrap: true
  rotatesWithoutTheLeaver: true
  opensForTheLeaver: false
  givesTheAdminTheManageGrant: boolean
  namesTheRemovalAndRotation: true
} {
  return {
    deletesTheWrap: true,
    rotatesWithoutTheLeaver: true,
    opensForTheLeaver: false,
    givesTheAdminTheManageGrant: input.wasTheOnlyManager,
    namesTheRemovalAndRotation: true,
  }
}

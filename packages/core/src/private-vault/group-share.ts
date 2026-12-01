/**
 * One item key for a group (spec 27.85, ENC-840..849).
 *
 * A group share keeps one wrap of the item key per member, so adding a member is
 * one wrap and removing one is one deletion. There is no group key.
 */

export const GROUP_SHARE_LIMITS = [
  'cannotHideTheAudienceFromTheStore',
  'cannotRevokeWhatARemovedMemberAlreadyHadWithoutRotating',
  'cannotOnboardAMemberWhileNoKeyHolderIsOnline',
  'cannotFreezeTheAudienceAgainstMembershipChanges',
  'cannotAvoidTheStorageCostOfOneWrapPerMember',
  'cannotProvideASingleGroupKey',
] as const

export const GROUP_WRAP_PASS = 200
export const GROUP_WAITING_DAYS = 90

export function groupShareLimits(): readonly string[] {
  return GROUP_SHARE_LIMITS
}

/** ENC-840: a group share wraps the key once per member. */
export function wrapsPerMember(input: { members: number }): {
  wraps: number
  theWrapListIsTheAudience: true
  oneSharedGroupKey: false
  removingAWrapRotatesTheKey: false
  aMemberWithoutAWrapWaits: true
} {
  return {
    wraps: input.members,
    theWrapListIsTheAudience: true,
    oneSharedGroupKey: false,
    removingAWrapRotatesTheKey: false,
    aMemberWithoutAWrapWaits: true,
  }
}

/** ENC-841: adding a member to a group share. */
export function addedMember(input: { keyHolderOnline: boolean }): {
  queuesOneWrap: true
  runsWhenAKeyHolderIsOnline: boolean
  showsTheWaitingState: boolean
  aSecondPassDuplicates: false
  recordsTheGroupAndTheMember: true
} {
  return {
    queuesOneWrap: true,
    runsWhenAKeyHolderIsOnline: input.keyHolderOnline,
    showsTheWaitingState: !input.keyHolderOnline,
    aSecondPassDuplicates: false,
    recordsTheGroupAndTheMember: true,
  }
}

/** ENC-842: removing a member from a group share. */
export function removedMember(input: { rotationRequested: boolean; editingSessionOpen: boolean }): {
  deletesTheWrapRow: true
  rotatesTheItemKey: boolean
  aCachedCopyStillOpens: boolean
  defersRotationDuringASession: boolean
  recordsTheMemberCounts: boolean
} {
  return {
    deletesTheWrapRow: true,
    rotatesTheItemKey: input.rotationRequested,
    aCachedCopyStillOpens: !input.rotationRequested,
    defersRotationDuringASession: input.rotationRequested && input.editingSessionOpen,
    recordsTheMemberCounts: input.rotationRequested,
  }
}

/** ENC-843: a group with a hundred members. */
export function largeGroup(input: { members: number; wrapped: number }): {
  showsTheWrappedCount: true
  passes: number
  passLimit: number
  earlierMembersRead: boolean
  laterMembersWait: boolean
} {
  return {
    showsTheWrappedCount: true,
    passes: Math.max(1, Math.ceil(input.members / GROUP_WRAP_PASS)),
    passLimit: GROUP_WRAP_PASS,
    earlierMembersRead: input.wrapped > 0,
    laterMembersWait: input.wrapped < input.members,
  }
}

/** ENC-844: a group share on an item under a hold. */
export function groupShareUnderAHold(input: { rotationRequested: boolean }): {
  wrapChangesAllowed: true
  recordsTheHold: true
  rotationDeferred: boolean
  tellsThePlacerOnAnAddition: true
  tellsThePlacerOnARemoval: false
} {
  return {
    wrapChangesAllowed: true,
    recordsTheHold: true,
    rotationDeferred: input.rotationRequested,
    tellsThePlacerOnAnAddition: true,
    tellsThePlacerOnARemoval: false,
  }
}

/** ENC-845: a wrap made for a member who then leaves the group. */
export function leftTheGroup(input: { queueRan: boolean }): {
  queuesARemoval: true
  wrapRemoved: boolean
  showsTheMemberAsLeaving: boolean
  recordsTheReason: true
  aRejoiningMemberNeedsNewWraps: true
} {
  return {
    queuesARemoval: true,
    wrapRemoved: input.queueRan,
    showsTheMemberAsLeaving: !input.queueRan,
    recordsTheReason: true,
    aRejoiningMemberNeedsNewWraps: true,
  }
}

/** ENC-846: a group key that someone asks for. */
export function groupKeyQuestion(): {
  groupKeyExists: false
  exportsGroupKeyMaterial: false
  answerIsOneSentence: true
  ownWrapShownAsPartOfTheAudience: true
} {
  return {
    groupKeyExists: false,
    exportsGroupKeyMaterial: false,
    answerIsOneSentence: true,
    ownWrapShownAsPartOfTheAudience: true,
  }
}

/** ENC-847: a group share and a member with no device. */
export function memberWithoutADevice(input: {
  hasPublishedKey: boolean
  daysSinceInvite: number
}): {
  hasAWrap: boolean
  queuesOnTheKeyAppearing: true
  readsPlainItems: true
  keepsTheQueueEntryForDays: number
  dropsTheQueueEntry: boolean
} {
  return {
    hasAWrap: input.hasPublishedKey,
    queuesOnTheKeyAppearing: true,
    readsPlainItems: true,
    keepsTheQueueEntryForDays: GROUP_WAITING_DAYS,
    dropsTheQueueEntry: input.daysSinceInvite >= GROUP_WAITING_DAYS,
  }
}

/** ENC-848: a wrap that fails for one member. */
export function failedWrap(input: { retries: number }): {
  recordedWithTheMemberAndACode: true
  retriesBeforeReporting: number
  othersInThePassAreApplied: true
  theMemberSeesAnError: false
  pointsAtABadPublishedKey: boolean
} {
  return {
    recordedWithTheMemberAndACode: true,
    retriesBeforeReporting: 2,
    othersInThePassAreApplied: true,
    theMemberSeesAnError: false,
    pointsAtABadPublishedKey: input.retries >= 2,
  }
}

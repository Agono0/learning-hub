/**
 * Sending an encrypted item in a message (spec 27.75, ENC-740..749).
 *
 * A message carries a link to the item and a share token, never a copy and never
 * key material. The link is only as private as the message it travels in, and the
 * share decides access on the recipient's device.
 */

export const SHARE_LINK_LIMITS = [
  'cannotKeepTheMessageTextSecret',
  'cannotStopARecipientCopyingAnItemTheyCanRead',
  'cannotStopAForwardCarryingTheLink',
  'cannotHideTheItemNameFromTheMessage',
  'cannotUndoADecryptionOnARecipientsDevice',
  'cannotVerifyTheMailboxBelongsToThePersonNamed',
] as const

export const OUTSIDE_SHARE_MAX_DAYS = 30

export function shareLinkLimits(): readonly string[] {
  return SHARE_LINK_LIMITS
}

/** ENC-740: a sent item is a link, not a copy. */
export function sentItemLink(input: { recipientHasShare: boolean }): {
  carriesKeyMaterial: false
  carriesItemIdAndShareToken: true
  needsAShareOrAnExpiringLink: boolean
  reflectsLaterChanges: true
  bodyHoldsCiphertext: false
  forwardsTheLinkWithTheMessage: true
} {
  return {
    carriesKeyMaterial: false,
    carriesItemIdAndShareToken: true,
    needsAShareOrAnExpiringLink: input.recipientHasShare,
    reflectsLaterChanges: true,
    bodyHoldsCiphertext: false,
    forwardsTheLinkWithTheMessage: true,
  }
}

/** ENC-741: what the recipient sees. */
export function recipientView(input: { hasTheKey: boolean }): {
  showsTheName: true
  showsABodyPreview: false
  keepsTheItemId: true
  checksAccessOnTheRecipientsDevice: true
  showsTheAccessMessage: boolean
  asksToSignInOnADeviceWithoutTheVault: boolean
} {
  return {
    showsTheName: true,
    showsABodyPreview: false,
    keepsTheItemId: true,
    checksAccessOnTheRecipientsDevice: true,
    showsTheAccessMessage: !input.hasTheKey,
    asksToSignInOnADeviceWithoutTheVault: !input.hasTheKey,
  }
}

/** ENC-742: an item sent to someone outside the workspace. */
export function outsideRecipient(input: { expiryDays: number | null; addressBound: boolean }): {
  refused: boolean
  requiresAnExpiry: true
  maxExpiryDays: number
  asksForACodeAtTheirAddress: true
  createdAtSendTime: true
  mailboxForwardingDefeatsTheBinding: boolean
} {
  return {
    refused: input.expiryDays === null || input.expiryDays > OUTSIDE_SHARE_MAX_DAYS,
    requiresAnExpiry: true,
    maxExpiryDays: OUTSIDE_SHARE_MAX_DAYS,
    asksForACodeAtTheirAddress: true,
    createdAtSendTime: true,
    mailboxForwardingDefeatsTheBinding: !input.addressBound,
  }
}

/** ENC-743: an item sent inside a thread that is later shared. */
export function forwardedThread(input: { readerHasShare: boolean }): {
  carriesTheLink: true
  givesAccessWithoutAShare: boolean
  convertsAForwardIntoAShare: false
  showsTheOriginalSender: true
  tellsTheSenderOnceOnARequest: true
} {
  return {
    carriesTheLink: true,
    givesAccessWithoutAShare: input.readerHasShare,
    convertsAForwardIntoAShare: false,
    showsTheOriginalSender: true,
    tellsTheSenderOnceOnARequest: true,
  }
}

/** ENC-744: an item deleted while a message points at it. */
export function deletedUnderALink(input: { restoredFromAHold: boolean }): {
  showsTheEndedLine: boolean
  showsAReason: false
  keyDestroyedWithTheDelete: true
  worksAgainAfterARestore: boolean
  notifiesTheSender: false
} {
  return {
    showsTheEndedLine: !input.restoredFromAHold,
    showsAReason: false,
    keyDestroyedWithTheDelete: true,
    worksAgainAfterARestore: input.restoredFromAHold,
    notifiesTheSender: false,
  }
}

/** ENC-745: revoking the share behind a message. */
export function revokedShare(): {
  appliesOnTheNextRequest: true
  editsTheMessage: false
  showsTheAccessEndedLine: true
  notesTheRevokeTimeForTheSender: true
  invalidatesALinkTokenAtOnce: true
  recallsTheMessage: false
} {
  return {
    appliesOnTheNextRequest: true,
    editsTheMessage: false,
    showsTheAccessEndedLine: true,
    notesTheRevokeTimeForTheSender: true,
    invalidatesALinkTokenAtOnce: true,
    recallsTheMessage: false,
  }
}

/** ENC-746: an item sent to a group. */
export function groupShare(input: { joinedLater: boolean; removed: boolean }): {
  coversFutureMembers: true
  showsTheGroupNameOnly: true
  reachesALaterMember: boolean
  endsAtRemoval: boolean
  letsTheSenderPickMembersOutOfTheGroup: false
  widerThanTheMessage: true
} {
  return {
    coversFutureMembers: true,
    showsTheGroupNameOnly: true,
    reachesALaterMember: input.joinedLater && !input.removed,
    endsAtRemoval: input.removed,
    letsTheSenderPickMembersOutOfTheGroup: false,
    widerThanTheMessage: true,
  }
}

/** ENC-747: an item sent with a note about its contents. */
export function noteAboutContents(input: { noteMatchesName: boolean }): {
  warnsOnce: boolean
  namesTheMatchedWord: boolean
  blocksTheSend: false
  readsTheBody: false
  checkedOnTheClient: true
  catchesAContentHintWithoutTheName: false
} {
  return {
    warnsOnce: input.noteMatchesName,
    namesTheMatchedWord: input.noteMatchesName,
    blocksTheSend: false,
    readsTheBody: false,
    checkedOnTheClient: true,
    catchesAContentHintWithoutTheName: false,
  }
}

/** ENC-748: an item sent from a vault the recipient cannot open. */
export function vaultTheRecipientCannotOpen(input: {
  recipientIsAMember: boolean
  atComposeTime: boolean
}): {
  refused: boolean
  namesTheVault: boolean
  namesTheItem: false
  checkedAtComposeAndAtSend: true
  offersToMoveToASharedVault: boolean
  leavesTheDraftIntact: boolean
} {
  return {
    refused: !input.recipientIsAMember,
    namesTheVault: !input.recipientIsAMember,
    namesTheItem: false,
    checkedAtComposeAndAtSend: true,
    offersToMoveToASharedVault: !input.recipientIsAMember,
    leavesTheDraftIntact: !input.atComposeTime || !input.recipientIsAMember,
  }
}

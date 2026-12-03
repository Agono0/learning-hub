/**
 * Comments on an encrypted item (spec 27.28, ENC-1236..1243).
 *
 * A comment is part of the item, so it is encrypted with the item's key and
 * those who can read the item can read the comment. The server sees counts and
 * sizes and nothing else. Nothing here encrypts or signs: callers supply the
 * key and the signer, and this module states what is inside the ciphertext and
 * what the server still learns.
 */

export const COMMENT_EARLIER_TEXT_DAYS = 30
export const COMMENT_ATTACHMENT_CAP_BYTES = 25 * 1024 * 1024

export const COMMENT_LIMITS = [
  'aCommentCannotHideThatCommentsHappen',
  'aCommentCannotHideMentionRouting',
  'aCommentCannotTakeBackWhatAMemberRead',
  'aCommentCannotHideAFileSize',
  'aCommentCannotStopAScreenshot',
  'aCommentCannotBeBothSearchableAndPrivate',
] as const

export function commentLimits(): readonly string[] {
  return COMMENT_LIMITS
}

/** ENC-1236: a comment uses the item's key. */
export function commentEnvelope(): {
  encryptedWith: 'itemKey'
  ownNonce: true
  signedByAuthor: true
  textAndTimeInside: true
  serverSees: { count: true; sizes: true; text: false }
} {
  return {
    encryptedWith: 'itemKey',
    ownNonce: true,
    signedByAuthor: true,
    textAndTimeInside: true,
    serverSees: { count: true, sizes: true, text: false },
  }
}

export function canComment(input: { holdsItemKey: boolean }): {
  allowed: boolean
  ciphertextOnlyRefused: true
} {
  return { allowed: input.holdsItemKey, ciphertextOnlyRefused: true }
}

export function removedMemberAfterRotation(): { opensNewComments: false; keepsWhatTheyRead: true } {
  return { opensNewComments: false, keepsWhatTheyRead: true }
}

/** ENC-1237: a notice carries fixed text and no author, item name or body. */
export function commentNotice(): {
  line: { key: 'vault.comment.notice' }
  fields: readonly []
  opensTo: 'locked'
  holdsText: false
  holdsAuthor: false
  holdsItemName: false
} {
  return {
    line: { key: 'vault.comment.notice' },
    fields: [],
    opensTo: 'locked',
    holdsText: false,
    holdsAuthor: false,
    holdsItemName: false,
  }
}

export function commentDigest(): { countsOnly: true; holdsText: false } {
  return { countsOnly: true, holdsText: false }
}

export function canMuteComments(): { perItem: true; perPerson: true } {
  return { perItem: true, perPerson: true }
}

/** ENC-1238: a mention names a member inside the ciphertext and routes by a hash. */
export function mention(input: { canReadItem: boolean; memberRemoved: boolean }): {
  memberIdInside: true
  routedBy: 'hashOfMemberId'
  serverReadsName: false
  delivered: boolean
  dropped: boolean
} {
  const dropped = !input.canReadItem || input.memberRemoved
  return {
    memberIdInside: true,
    routedBy: 'hashOfMemberId',
    serverReadsName: false,
    delivered: !dropped,
    dropped,
  }
}

/** ENC-1239: an edit replaces the ciphertext and the earlier text is a version. */
export function editComment(): {
  replacesCiphertext: true
  earlierTextIsVersion: true
  ownerReadsEarlierForDays: number
  readersSeeEditedMark: true
} {
  return {
    replacesCiphertext: true,
    earlierTextIsVersion: true,
    ownerReadsEarlierForDays: COMMENT_EARLIER_TEXT_DAYS,
    readersSeeEditedMark: true,
  }
}

export function deleteComment(input: { ageDays: number }): {
  unreadable: boolean
  ownerReadsEarlier: boolean
} {
  return {
    unreadable: input.ageDays > COMMENT_EARLIER_TEXT_DAYS,
    ownerReadsEarlier: input.ageDays <= COMMENT_EARLIER_TEXT_DAYS,
  }
}

/** ENC-1240: a reaction is a small encrypted record and the server sees a count. */
export function reaction(): {
  smallEncryptedRecord: true
  serverSeesCountOnly: true
  serverSeesSymbol: false
  namesSettingFollowsItem: true
} {
  return {
    smallEncryptedRecord: true,
    serverSeesCountOnly: true,
    serverSeesSymbol: false,
    namesSettingFollowsItem: true,
  }
}

export function removedMemberReactionsLeave(): { leavesDisplay: true; keepsWhatTheySaw: true } {
  return { leavesDisplay: true, keepsWhatTheySaw: true }
}

/** ENC-1241: an attachment in a comment follows the item's file rules. */
export function commentAttachment(input: { bytes: number }): {
  ownNonce: true
  allowed: boolean
  capBytes: number
  fileNameInside: true
  sizeVisible: true
  removalDeletesBlob: true
} {
  return {
    ownNonce: true,
    allowed: input.bytes <= COMMENT_ATTACHMENT_CAP_BYTES,
    capBytes: COMMENT_ATTACHMENT_CAP_BYTES,
    fileNameInside: true,
    sizeVisible: true,
    removalDeletesBlob: true,
  }
}

/** ENC-1242: a rotation re-encrypts old comments in the background and keeps the count. */
export function commentRotation(input: { count: number; reencrypted: number; lost?: number }): {
  runsInBackground: true
  countUnchanged: boolean
  oldKeyReadableUntilDone: boolean
  pending: number
  lost: number
} {
  return {
    runsInBackground: true,
    countUnchanged: input.reencrypted <= input.count,
    oldKeyReadableUntilDone: input.reencrypted < input.count,
    pending: Math.max(0, input.count - input.reencrypted),
    lost: input.lost ?? 0,
  }
}

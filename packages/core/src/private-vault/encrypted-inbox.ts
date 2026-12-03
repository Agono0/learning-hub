/**
 * Encrypted mail in a shared inbox (spec 27.64, ENC-630..639).
 *
 * Mail to a shared address is encrypted to an inbox key and membership is
 * access to that key. A restricted thread carries its own key, an attachment
 * rides the message key and is scanned on the device, and an outside sender has
 * no key relationship so the product marks the message instead of trusting it.
 * These functions take the membership and envelope facts as input.
 */

export const ENCRYPTED_INBOX_LIMITS = [
  'cannotHideTheEnvelope',
  'cannotHideASubject',
  'cannotScanAnAttachmentOnTheServer',
  'cannotStopAMemberCopyingAMessage',
  'cannotProtectMailSentInTheClearToAnOutsideSender',
  'cannotReachADepartedMembersDevice',
] as const

export const INBOX_KEY_ROTATION_DAYS = 90
export const ENVELOPE_FIELDS = ['sender', 'recipient', 'time', 'sizeBand', 'threadId'] as const

export function encryptedInboxLimits(): readonly string[] {
  return ENCRYPTED_INBOX_LIMITS
}

/** ENC-630: one inbox key, and membership is the access. */
export function inboxMessage(input: { isMember: boolean; addedAfterTheHistory: boolean }): {
  encryptedToTheInboxKey: true
  wrappedForEachMember: true
  serviceStoresCiphertextAndEnvelope: true
  serviceStoresABody: false
  memberLeavingLosesTheKeyOnTheNextRequest: true
  newMemberReadsTheWholeHistory: boolean
  envelopeFields: readonly string[]
  rotationDays: number
} {
  return {
    encryptedToTheInboxKey: true,
    wrappedForEachMember: true,
    serviceStoresCiphertextAndEnvelope: true,
    serviceStoresABody: false,
    memberLeavingLosesTheKeyOnTheNextRequest: true,
    newMemberReadsTheWholeHistory: input.isMember && input.addedAfterTheHistory,
    envelopeFields: ENVELOPE_FIELDS,
    rotationDays: INBOX_KEY_ROTATION_DAYS,
  }
}

/** ENC-631: a restricted thread carries its own key. */
export function restrictedThread(input: { memberHasTheThreadKey: boolean }): {
  ownThreadKey: true
  visibleInTheListWithSubjectAndTime: true
  bodyAvailable: boolean
  subjectStaysVisible: true
  restrictionRecorded: true
  rotationIndependentOfTheInbox: true
} {
  return {
    ownThreadKey: true,
    visibleInTheListWithSubjectAndTime: true,
    bodyAvailable: input.memberHasTheThreadKey,
    subjectStaysVisible: true,
    restrictionRecorded: true,
    rotationIndependentOfTheInbox: true,
  }
}

/** ENC-632: an attachment rides the message key and is scanned on the device. */
export function inboxAttachment(input: { deviceScanFlagsIt: boolean }): {
  derivedFromTheMessageKey: true
  scannedOnTheRecipientDevice: boolean
  opened: boolean
  personToldOnce: boolean
  serviceCanScanIt: false
  exactSizeInTheEnvelope: false
  forwardReEncryptsUnderTheNewKey: true
} {
  return {
    derivedFromTheMessageKey: true,
    scannedOnTheRecipientDevice: true,
    opened: !input.deviceScanFlagsIt,
    personToldOnce: input.deviceScanFlagsIt,
    serviceCanScanIt: false,
    exactSizeInTheEnvelope: false,
    forwardReEncryptsUnderTheNewKey: true,
  }
}

/** ENC-633: an outside sender is marked, not trusted. */
export function outsideSender(input: { hasAKeyRelationship: boolean }): {
  outsideMarkerShown: boolean
  showsTheRawAddress: true
  showsASenderDisplayNameAsIdentity: false
  showsItAsAnUnverifiedLabel: boolean
  secretReplyPossible: boolean
  refusesToSendASecretInTheClear: boolean
  offersAPlainMessageWithAWarning: boolean
} {
  return {
    outsideMarkerShown: !input.hasAKeyRelationship,
    showsTheRawAddress: true,
    showsASenderDisplayNameAsIdentity: false,
    showsItAsAnUnverifiedLabel: !input.hasAKeyRelationship,
    secretReplyPossible: input.hasAKeyRelationship,
    refusesToSendASecretInTheClear: !input.hasAKeyRelationship,
    offersAPlainMessageWithAWarning: !input.hasAKeyRelationship,
  }
}

/** ENC-634: forwarding is a new message with its own key. */
export function forwardedMessage(): {
  decryptsAndReEncryptsOnTheSenderDevice: true
  serviceSeesTwoMessages: true
  recordsProvenance: true
  widensTheOriginalAudience: false
  forwardIsRestrictedByTheOriginalsThreadRule: false
  recordCarriesABody: false
} {
  return {
    decryptsAndReEncryptsOnTheSenderDevice: true,
    serviceSeesTwoMessages: true,
    recordsProvenance: true,
    widensTheOriginalAudience: false,
    forwardIsRestrictedByTheOriginalsThreadRule: false,
    recordCarriesABody: false,
  }
}

/** ENC-635: search runs on the device, over what it can read. */
export function inboxSearch(input: { hasTheThreadKey: boolean; deviceHasSynced: boolean }): {
  queryLeavesTheDevice: false
  serverSideSearchEndpoint: false
  indexed: boolean
  bodyMatchReturned: boolean
  subjectShownForARestrictedThread: boolean
  snippetShownForARestrictedThread: boolean
  searchesNothingBeforeASync: boolean
} {
  return {
    queryLeavesTheDevice: false,
    serverSideSearchEndpoint: false,
    indexed: input.hasTheThreadKey && input.deviceHasSynced,
    bodyMatchReturned: input.hasTheThreadKey && input.deviceHasSynced,
    subjectShownForARestrictedThread: !input.hasTheThreadKey,
    snippetShownForARestrictedThread: false,
    searchesNothingBeforeASync: !input.deviceHasSynced,
  }
}

/** ENC-636: retention deletes messages, then destroys the key. */
export function inboxRetention(input: {
  messagesUnderTheKey: number
  heldMessagesUnderTheKey: number
}): {
  deletesOnSchedule: true
  writesADeletionRecord: true
  destroysTheKey: boolean
  legalHoldSuspendsDeletion: boolean
  perMessageRetention: false
  recordCarriesTheSubject: false
  personsOwnCopyAffected: false
} {
  return {
    deletesOnSchedule: true,
    writesADeletionRecord: true,
    destroysTheKey: input.messagesUnderTheKey === 0 && input.heldMessagesUnderTheKey === 0,
    legalHoldSuspendsDeletion: input.heldMessagesUnderTheKey > 0,
    perMessageRetention: false,
    recordCarriesTheSubject: false,
    personsOwnCopyAffected: false,
  }
}

/** ENC-637: a lost device is wiped and the inbox key rotated. */
export function lostInboxDevice(input: { deviceConnected: boolean }): {
  wipesTheDevice: true
  rotatesTheInboxKey: true
  wrapsForRemainingMembersOnly: true
  oldMessagesStayReadableUnderTheOldKey: true
  membershipUnchanged: true
  cachedCopyOnTheLostDeviceReachable: boolean
  membersToldOnce: true
} {
  return {
    wipesTheDevice: true,
    rotatesTheInboxKey: true,
    wrapsForRemainingMembersOnly: true,
    oldMessagesStayReadableUnderTheOldKey: true,
    membershipUnchanged: true,
    cachedCopyOnTheLostDeviceReachable: !input.deviceConnected,
    membersToldOnce: true,
  }
}

/** ENC-638: membership, restrictions and rotations, and not reads. */
export function inboxAudit(input: { readReportRequested: boolean }): {
  records: readonly string[]
  recordsARead: false
  readReportAuditedWithAReason: boolean
  carriesASubject: false
  carriesABody: false
  readableByTheOwnerAndAdmins: true
} {
  return {
    records: ['memberAdded', 'memberRemoved', 'restrictionSet', 'rotation', 'retentionChanged'],
    recordsARead: false,
    readReportAuditedWithAReason: input.readReportRequested,
    carriesASubject: false,
    carriesABody: false,
    readableByTheOwnerAndAdmins: true,
  }
}

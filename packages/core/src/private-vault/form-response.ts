/**
 * Answers to a form, encrypted (spec 27.67, ENC-660..669).
 *
 * A response is encrypted to the form owner's key, so the service stores
 * ciphertext and a submission record and cannot open either. A reviewer reads
 * only the responses whose keys were wrapped for them, and an owner's key going
 * away makes responses unreadable rather than empty. These functions take the
 * responder, owner and reviewer state as input.
 */

export const ENCRYPTED_FORM_LIMITS = [
  'cannotHideAResponseFromTheOwner',
  'cannotKeepResponsesReadableAfterTheOwnersKeyIsDestroyed',
  'cannotStopTheOwnerExportingAndSharingAnswers',
  'cannotVerifyARespondersIdentity',
  'cannotScanAnAttachmentOnTheServer',
  'cannotAnonymiseAResponseFromAPersonWhoAddsTheirAddress',
] as const

export const FORM_EXPORT_BATCH_SIZE = 50
export const SENSITIVE_FORM_RETENTION_DAYS = 90

export function encryptedFormLimits(): readonly string[] {
  return ENCRYPTED_FORM_LIMITS
}

/** ENC-660: encrypted to the owner, opened on the owner's device. */
export function formResponse(input: { responderSavesACopy: boolean }): {
  encryptedOnTheResponderDevice: true
  serviceStoresCiphertextAndASubmissionRecord: true
  onlyTheOwnersKeyOpensIt: true
  serviceHoldsTheOwnersKey: false
  responderKeepsACopy: boolean
  plaintextReturnsToTheService: false
  recordHoldsAnswersOrFieldNames: false
} {
  return {
    encryptedOnTheResponderDevice: true,
    serviceStoresCiphertextAndASubmissionRecord: true,
    onlyTheOwnersKeyOpensIt: true,
    serviceHoldsTheOwnersKey: false,
    responderKeepsACopy: input.responderSavesACopy,
    plaintextReturnsToTheService: false,
    recordHoldsAnswersOrFieldNames: false,
  }
}

/** ENC-661: an anonymous responder, with a removal reference. */
export function anonymousResponder(): {
  needsNoAccount: true
  usesAOneTimeSymmetricKey: true
  wrapsThatKeyToTheOwnersPublicKey: true
  deletesTheOneTimeKeyAfterSubmit: true
  canDecryptItsOwnResponseAfterwards: false
  referenceLetsThemAskForRemoval: true
  referenceIsADecryptionKey: false
  referenceShownOnce: true
} {
  return {
    needsNoAccount: true,
    usesAOneTimeSymmetricKey: true,
    wrapsThatKeyToTheOwnersPublicKey: true,
    deletesTheOneTimeKeyAfterSubmit: true,
    canDecryptItsOwnResponseAfterwards: false,
    referenceLetsThemAskForRemoval: true,
    referenceIsADecryptionKey: false,
    referenceShownOnce: true,
  }
}

/** ENC-662: a response the owner cannot open is listed, not hidden. */
export function unreadableResponse(input: {
  reason: 'keyNotOnThisDevice' | 'keyDestroyed' | 'keyChangedSincePublication'
}): {
  listedWithTimeAndSizeBand: true
  reason: string
  reasons: readonly string[]
  permanentlyUnreadable: boolean
  warnsBeforeRotatingAPublishedFormsKey: true
} {
  return {
    listedWithTimeAndSizeBand: true,
    reason: input.reason,
    reasons: ['keyNotOnThisDevice', 'keyDestroyed', 'keyChangedSincePublication'],
    permanentlyUnreadable: input.reason === 'keyDestroyed',
    warnsBeforeRotatingAPublishedFormsKey: true,
  }
}

/** ENC-663: a reviewer reads only what was wrapped for them. */
export function formReviewer(input: { responsesSelected: number }): {
  eachResponseHasItsOwnContentKey: true
  wrapsOnlyTheSelectedResponses: boolean
  removingAReviewerUnwrapsWhatTheyRead: false
  readsOnTheReviewersDevice: true
  plaintextReturnsToTheService: false
  wrappingListShownPerResponse: true
  ownerCanAlwaysOpenEveryResponse: true
} {
  return {
    eachResponseHasItsOwnContentKey: true,
    wrapsOnlyTheSelectedResponses: input.responsesSelected > 0,
    removingAReviewerUnwrapsWhatTheyRead: false,
    readsOnTheReviewersDevice: true,
    plaintextReturnsToTheService: false,
    wrappingListShownPerResponse: true,
    ownerCanAlwaysOpenEveryResponse: true,
  }
}

/** ENC-664: an export assembled on the owner's device. */
export function formExport(input: { unreadableResponses: number }): {
  assembledOnTheOwnersDevice: true
  batchSize: number
  encryptedWithAPassphraseTheOwnerSets: true
  plaintextReachesTheService: false
  listsUnreadableResponsesInTheManifest: boolean
  recordedWithCountAndActor: true
  passphraseReset: false
} {
  return {
    assembledOnTheOwnersDevice: true,
    batchSize: FORM_EXPORT_BATCH_SIZE,
    encryptedWithAPassphraseTheOwnerSets: true,
    plaintextReachesTheService: false,
    listsUnreadableResponsesInTheManifest: input.unreadableResponses > 0,
    recordedWithCountAndActor: true,
    passphraseReset: false,
  }
}

/** ENC-665: an attachment rides the response key. */
export function responseAttachment(input: { deviceScanFlagsIt: boolean }): {
  keyDerivesFromTheResponseKey: true
  sameWrappingSet: true
  scannedOnTheOwnersDevice: true
  opened: boolean
  serviceCanScanIt: false
  exactSizeInTheRecord: false
  deletedWithTheResponse: true
} {
  return {
    keyDerivesFromTheResponseKey: true,
    sameWrappingSet: true,
    scannedOnTheOwnersDevice: true,
    opened: !input.deviceScanFlagsIt,
    serviceCanScanIt: false,
    exactSizeInTheRecord: false,
    deletedWithTheResponse: true,
  }
}

/** ENC-666: retention takes the ciphertext and the key together. */
export function formRetention(input: { legalHoldActive: boolean }): {
  retentionDays: number
  deletesCiphertextAndWrappingsInOneAction: boolean
  recordKeepsTimeSizeBandAndReason: true
  legalHoldSuspendsIt: boolean
  noResponseKeySurvives: boolean
  exportedCopyAffected: false
} {
  return {
    retentionDays: SENSITIVE_FORM_RETENTION_DAYS,
    deletesCiphertextAndWrappingsInOneAction: !input.legalHoldActive,
    recordKeepsTimeSizeBandAndReason: true,
    legalHoldSuspendsIt: input.legalHoldActive,
    noResponseKeySurvives: !input.legalHoldActive,
    exportedCopyAffected: false,
  }
}

/** ENC-667: a form whose owner leaves. */
export function formOwnerLeft(input: { republishedUnderANewOwner: boolean }): {
  closesTheForm: true
  responsesBecomeUnreadable: boolean
  adminCanOpenThem: false
  republishingMakesOldResponsesReadable: false
  adminSeesTheUnreadableCount: true
  republished: boolean
} {
  return {
    closesTheForm: true,
    responsesBecomeUnreadable: !input.republishedUnderANewOwner,
    adminCanOpenThem: false,
    republishingMakesOldResponsesReadable: false,
    adminSeesTheUnreadableCount: true,
    republished: input.republishedUnderANewOwner,
  }
}

/** ENC-668: the record of a form, and never an answer. */
export function formRecord(): {
  fields: readonly string[]
  holdsAnswersOrFieldNames: false
  recordsEveryReviewerRead: false
  readableByTheOwnerAndAdmins: true
  followsTheAccountAuditRetention: true
} {
  return {
    fields: ['submittedAt', 'sizeBand', 'keyReference', 'wrappingChanges'],
    holdsAnswersOrFieldNames: false,
    recordsEveryReviewerRead: false,
    readableByTheOwnerAndAdmins: true,
    followsTheAccountAuditRetention: true,
  }
}

/**
 * What is left after an item is deleted (spec 27.63, ENC-620..629).
 *
 * A deletion leaves one row with an id, a time, an actor, a coarse size band
 * and a reason class, and never a title, an excerpt or a hash. A hash of known
 * content would confirm the content, so the product refuses to keep one. These
 * functions take the deletion route and state as input and state the row.
 */

export const DELETION_RECORD_LIMITS = [
  'cannotHideThatContentExisted',
  'cannotProveWhatWasDeleted',
  'cannotBeKeptShorterThanTheAuditRetention',
  'cannotBeProducedForADeletedWorkspaceBeyondTheCountsRecord',
  'cannotBeRemovedByThePersonWhoDeletedTheItem',
  'cannotBeUsedToConfirmACandidateDocument',
] as const

export const SIZE_BANDS = ['under1k', 'under10k', 'under100k', 'under1m', 'over1m'] as const
export const REASON_CLASSES = [
  'person',
  'retention',
  'workspaceDeletion',
  'keyDestruction',
  'moderation',
] as const
export const WORKSPACE_DELETION_SMALLEST_BAND = 'underTen'

export function deletionRecordLimits(): readonly string[] {
  return DELETION_RECORD_LIMITS
}

/** ENC-620: one row, no content. */
export function deletionRecord(input: { reason: (typeof REASON_CLASSES)[number] }): {
  fields: readonly string[]
  sizeBands: readonly string[]
  reasonClasses: readonly string[]
  reason: string
  holdsATitle: false
  holdsAnExcerpt: false
  holdsAContentHash: false
  holdsACiphertextHash: false
  writtenInTheSameTransactionAsTheRemoval: true
  readableByThePersonAndAdmins: true
} {
  return {
    fields: ['itemId', 'deletedAt', 'actor', 'sizeBand', 'reasonClass'],
    sizeBands: SIZE_BANDS,
    reasonClasses: REASON_CLASSES,
    reason: input.reason,
    holdsATitle: false,
    holdsAnExcerpt: false,
    holdsAContentHash: false,
    holdsACiphertextHash: false,
    writtenInTheSameTransactionAsTheRemoval: true,
    readableByThePersonAndAdmins: true,
  }
}

/** ENC-621: no hash, and the reason stated. */
export function hashAfterDeletion(): {
  keepsAContentHash: false
  keepsACiphertextHash: false
  aHashWouldConfirmACandidate: true
  integrityHashesLiveOnlyWhileTheItemLives: true
  auditProofIsTheIdAndTime: true
  helpSaysAHashCannotBeProvided: true
} {
  return {
    keepsAContentHash: false,
    keepsACiphertextHash: false,
    aHashWouldConfirmACandidate: true,
    integrityHashesLiveOnlyWhileTheItemLives: true,
    auditProofIsTheIdAndTime: true,
    helpSaysAHashCannotBeProvided: true,
  }
}

/** ENC-622: a deleted version has its own row. */
export function versionDeletionRecord(input: {
  deletedByRetention: boolean
  itemStillReadable: boolean
}): {
  fields: readonly string[]
  namesTheRuleInsteadOfAPerson: boolean
  deletesTheItemsRecord: false
  itemHistoryShowsItAsRemoved: boolean
  destroyedKeyRecordedOnTheVersionRow: true
  keptAsLongAsTheItemsRecord: true
} {
  return {
    fields: ['itemId', 'version', 'deletedAt', 'actor'],
    namesTheRuleInsteadOfAPerson: input.deletedByRetention,
    deletesTheItemsRecord: false,
    itemHistoryShowsItAsRemoved: input.itemStillReadable,
    destroyedKeyRecordedOnTheVersionRow: true,
    keptAsLongAsTheItemsRecord: true,
  }
}

/** ENC-623: a deleted workspace leaves counts, not rows. */
export function workspaceDeletionRecord(input: { smallestBandIsUnderTen: boolean }): {
  fields: readonly string[]
  keepsPerItemRows: false
  countsAreCoarse: boolean
  survivesInTheAccountAuditExport: true
  namesTheRuleOrThePerson: true
  smallestBand: string
} {
  return {
    fields: ['workspaceId', 'deletedAt', 'actor', 'countsByItemType'],
    keepsPerItemRows: false,
    countsAreCoarse: input.smallestBandIsUnderTen,
    survivesInTheAccountAuditExport: true,
    namesTheRuleOrThePerson: true,
    smallestBand: WORKSPACE_DELETION_SMALLEST_BAND,
  }
}

/** ENC-624: the record lives as long as the audit log. */
export function deletionRecordRetention(input: {
  retentionDays: number
  legalHoldActive: boolean
}): {
  retentionDays: number
  statedBeforeTheConfirmation: true
  extendedByALegalHold: boolean
  trimmedByTheAuditJob: true
  deletedEarlyOnAccountDeletion: false
} {
  return {
    retentionDays: input.retentionDays,
    statedBeforeTheConfirmation: true,
    extendedByALegalHold: input.legalHoldActive,
    trimmedByTheAuditJob: true,
    deletedEarlyOnAccountDeletion: false,
  }
}

/** ENC-625: a record written before the bytes go. */
export function deletionAfterRecord(input: { ciphertextRemovalFailed: boolean }): {
  recordAndRemovalInOneTransaction: true
  repairJobRemovesTheBytes: boolean
  repairRowLinkedByTheItemId: true
  restoresTheItem: false
  tellsThePerson: false
  alertsTheOperatorsAfterHours: number
  unreadableInBetween: true
} {
  return {
    recordAndRemovalInOneTransaction: true,
    repairJobRemovesTheBytes: input.ciphertextRemovalFailed,
    repairRowLinkedByTheItemId: true,
    restoresTheItem: false,
    tellsThePerson: false,
    alertsTheOperatorsAfterHours: input.ciphertextRemovalFailed ? 24 : 0,
    unreadableInBetween: true,
  }
}

/** ENC-626: a hold blocks the deletion and records the attempt. */
export function deletionAndHold(input: { legalHoldActive: boolean }): {
  refused: boolean
  writesADeletionRecord: boolean
  recordsTheAttempt: boolean
  itemStaysReadable: boolean
  namesTheHoldByReference: boolean
  visibleAsACountToAnAdmin: true
} {
  return {
    refused: input.legalHoldActive,
    writesADeletionRecord: !input.legalHoldActive,
    recordsTheAttempt: input.legalHoldActive,
    itemStaysReadable: input.legalHoldActive,
    namesTheHoldByReference: input.legalHoldActive,
    visibleAsACountToAnAdmin: true,
  }
}

/** ENC-627: a person asks what was deleted. */
export function personAsksWhatWasDeleted(): {
  returnsIdsTimesAndReasonClasses: true
  returnsTitles: false
  returnsSizeBands: false
  deliveredAsAFileWithinDays: number
  emailedInTheClear: false
  recordedAsADataRequest: true
  anIdAloneMayIdentifyTheItem: true
} {
  return {
    returnsIdsTimesAndReasonClasses: true,
    returnsTitles: false,
    returnsSizeBands: false,
    deliveredAsAFileWithinDays: 30,
    emailedInTheClear: false,
    recordedAsADataRequest: true,
    anIdAloneMayIdentifyTheItem: true,
  }
}

/** ENC-628: a deleted secret field records the label and destroys the key. */
export function fieldDeletionRecord(): {
  fields: readonly string[]
  destroysTheFieldKey: true
  revealAfterDeletionFails: true
  keepsTheLabel: true
  deletesThePeopleList: true
  keptForTheSamePeriodAsTheItemRecords: true
} {
  return {
    fields: ['itemId', 'fieldLabel', 'deletedAt', 'actor'],
    destroysTheFieldKey: true,
    revealAfterDeletionFails: true,
    keepsTheLabel: true,
    deletesThePeopleList: true,
    keptForTheSamePeriodAsTheItemRecords: true,
  }
}

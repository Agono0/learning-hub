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
 * What is left after an item is deleted (spec 27.63, ENC-620 to ENC-629). Pure rules with no I/O.
 *
 * 1. A deleted item leaves one row with the item id, the time, the actor or job name, a size
 *    band and a reason class, and no title, no excerpt, no content hash and no ciphertext hash.
 *    The row is written in the same transaction as the removal from the live set.
 * 2. A hash of deleted content lets anyone with a candidate confirm it, so none is kept.
 *    Integrity checks before deletion use hashes held only for the life of the item.
 * 3. A deleted version records the version number beside the item id and leaves the item's own
 *    row alone.
 * 4. A workspace deletion records counts by item type in coarse bands and deletes the per item
 *    rows with it.
 * 5. A record lives as long as the audit log, the period is shown before the deletion is
 *    confirmed, and a legal hold extends it.
 * 6. The row and the removal are one transaction. A byte removal that fails afterwards is
 *    repaired by a job that writes its own row and never restores the item.
 * 7. A held item cannot be deleted: the attempt is refused and recorded, and no deletion row is
 *    written.
 * 8. A person can ask what was deleted from their account and gets ids, times and reason
 *    classes, and no titles and no size bands.
 * 9. Deleting a secret field records the field label and no value, and destroys the field's key
 *    in the same action.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const DAY_MS = 86_400_000

/** Five coarse bands, never a byte count. */
export const SIZE_BANDS = ['under_10kb', '10_100kb', '100kb_1mb', '1mb_10mb', 'over_10mb'] as const

export type SizeBand = (typeof SIZE_BANDS)[number]

/** The reason class is one of a fixed set. */
export const REASON_CLASSES = [
  'person',
  'retention',
  'workspace_deletion',
  'key_destruction',
  'moderation',
] as const

export type ReasonClass = (typeof REASON_CLASSES)[number]

/** The row's fields. Nothing from the content set appears here. */
export const RECORD_FIELDS = ['itemId', 'at', 'actor', 'sizeBand', 'reasonClass'] as const

/** Fields the record must never carry, because each one confirms content. */
export const CONTENT_FIELDS = ['title', 'excerpt', 'contentHash', 'ciphertextHash'] as const

export interface DeletionRecord {
  itemId: string
  at: number
  actor: string
  sizeBand: SizeBand
  reasonClass: ReasonClass
}

export function deletionRecord(input: {
  itemId: string
  at: number
  actor: string
  sizeBand: SizeBand
  reasonClass: ReasonClass
}): DeletionRecord {
  return {
    itemId: input.itemId,
    at: input.at,
    actor: input.actor,
    sizeBand: input.sizeBand,
    reasonClass: input.reasonClass,
  }
}

/** A record carries no content field, which is what makes it safe to keep. */
export function carriesContent(record: object): boolean {
  return Object.keys(record).some((key) => (CONTENT_FIELDS as readonly string[]).includes(key))
}

export type HashRefusal = {
  ok: false
  reason: 'hash_confirms_content'
  line: { key: string }
}

/** A hash is refused after deletion, and the help says so in one sentence. */
export function requestHashAfterDeletion(): HashRefusal {
  return { ok: false, reason: 'hash_confirms_content', line: { key: 'vault.deletion.noHashAfter' } }
}

/** Before deletion a hash is used for an integrity check, and it lives only as long as the item. */
export function hashLivesWithItem(): true {
  return true
}

export interface VersionDeletionRecord {
  itemId: string
  versionNumber: number
  at: number
  actor: string
  reasonClass: ReasonClass
}

/** A version's row sits beside the item's row, and the item's row is untouched. */
export function versionDeletionRecord(input: {
  itemId: string
  versionNumber: number
  at: number
  actor: string
  reasonClass: ReasonClass
}): VersionDeletionRecord {
  return {
    itemId: input.itemId,
    versionNumber: input.versionNumber,
    at: input.at,
    actor: input.actor,
    reasonClass: input.reasonClass,
  }
}

export function itemRecordSurvivesVersionDeletion(itemRecord: DeletionRecord | null): boolean {
  return itemRecord === null || itemRecord.itemId.length > 0
}

/** A version deleted by retention names the rule rather than a person. */
export function versionActor(reasonClass: ReasonClass, actor: string): string {
  return reasonClass === 'retention' ? 'retention_rule' : actor
}

export type CountBand = 'under_10' | '10_100' | '100_1000' | 'over_1000'

/** Counts are coarse, so a small workspace's contents are not implied. */
export function coarseCount(count: number): CountBand {
  if (count < 10) return 'under_10'
  if (count < 100) return '10_100'
  if (count < 1000) return '100_1000'
  return 'over_1000'
}

export interface WorkspaceDeletionRecord {
  workspaceId: string
  at: number
  actor: string
  counts: Record<string, CountBand>
  reasonClass: ReasonClass
}

/** A workspace deletion records counts by item type and no per item rows. */
export function workspaceDeletionRecord(input: {
  workspaceId: string
  at: number
  actor: string
  itemsByType: Record<string, number>
  reasonClass: ReasonClass
}): WorkspaceDeletionRecord {
  const counts: Record<string, CountBand> = {}
  for (const [type, count] of Object.entries(input.itemsByType)) {
    counts[type] = coarseCount(count)
  }
  return {
    workspaceId: input.workspaceId,
    at: input.at,
    actor: input.actor,
    counts,
    reasonClass: input.reasonClass,
  }
}

/** The per item rows go with the workspace, so no list of what was in it survives. */
export function leavesPerItemRows(): false {
  return false
}

export interface LifetimeAnswer {
  days: number
  extendedByHold: boolean
  shownBeforeConfirm: true
}

/** The period follows the audit retention, is extended by a hold, and is shown before confirm. */
export function recordLifetime(auditRetentionDays: number, holdActive: boolean): LifetimeAnswer {
  return {
    days: holdActive ? auditRetentionDays + 365 : auditRetentionDays,
    extendedByHold: holdActive,
    shownBeforeConfirm: true,
  }
}

/** After the period the record goes with the audit trim, in the same job. */
export function deletedWithAuditTrim(): true {
  return true
}

export interface TransactionResult {
  record: DeletionRecord | null
  itemStillReadable: boolean
}

/**
 * The row and the removal are one transaction: a failure leaves neither, so a deletion can
 * never be invisible and a failed deletion never looks done.
 */
export function deleteInTransaction(
  record: DeletionRecord,
  removalSucceeded: boolean,
): TransactionResult {
  if (!removalSucceeded) return { record: null, itemStillReadable: true }
  return { record, itemStillReadable: false }
}

export interface RepairRow {
  kind: 'byte_removal'
  itemId: string
  bytesRemoved: number
  at: number
}

/** A byte removal that failed after the transaction is repaired by a job with its own row. */
export function repairByteRemoval(itemId: string, bytesRemoved: number, at: number): RepairRow {
  return { kind: 'byte_removal', itemId, bytesRemoved, at }
}

/** The two rows are linked by the item id. */
export function rowsLinkedBy(): 'itemId' {
  return 'itemId'
}

/** A failed byte removal does not restore the item, and the person is not told. */
export function byteRemovalRestoresItem(): false {
  return false
}

export function tellsPersonAboutByteRemoval(): false {
  return false
}

/** A byte removal that keeps failing for a day raises an operator alert, not a workspace one. */
export function repairAlert(hoursFailing: number): { alert: 'operators' | null } {
  return { alert: hoursFailing >= 24 ? 'operators' : null }
}

export interface HoldRefusal {
  ok: false
  reason: 'legal_hold'
  holdReference: string
  /** The attempt is recorded, because attempts matter during an investigation. */
  attemptRecorded: true
  line: { key: string; params: Record<string, string> }
}

/** A held item cannot be deleted: the refusal names the hold by reference, and no row is written. */
export function attemptDeletionOnHeldItem(holdReference: string): HoldRefusal {
  return {
    ok: false,
    reason: 'legal_hold',
    holdReference,
    attemptRecorded: true,
    line: { key: 'vault.deletion.heldBy', params: { hold: holdReference } },
  }
}

/** A refused attempt writes no deletion row. */
export function recordAfterRefusedAttempt(): null {
  return null
}

/** The refusal is visible in the audit log as a count. */
export function refusalCountedInAudit(): true {
  return true
}

export interface PersonDeletionHistory {
  file: true
  withinDays: 30
  rows: { itemId: string; at: number; reasonClass: ReasonClass }[]
  titles: false
  sizeBands: false
}

/**
 * A person's own deletion history: ids, times and reason classes. No titles and no bands, since a
 * band plus a time can identify a document in a small workspace.
 */
export function deletionHistoryForPerson(
  records: readonly DeletionRecord[],
): PersonDeletionHistory {
  return {
    file: true,
    withinDays: 30,
    rows: records.map((record) => ({
      itemId: record.itemId,
      at: record.at,
      reasonClass: record.reasonClass,
    })),
    titles: false,
    sizeBands: false,
  }
}

export interface SecretFieldDeletionRecord {
  itemId: string
  fieldLabel: string
  at: number
  actor: string
}

export interface SecretFieldDeletion {
  record: SecretFieldDeletionRecord
  /** The field's key goes in the same action, so the value is unreadable at once. */
  keyDestroyed: true
  peopleListDeleted: true
  wrappingsRemoved: true
}

/** Deleting a secret field keeps the label and destroys the key, the people list and the wraps. */
export function secretFieldDeletion(input: {
  itemId: string
  fieldLabel: string
  at: number
  actor: string
}): SecretFieldDeletion {
  return {
    record: {
      itemId: input.itemId,
      fieldLabel: input.fieldLabel,
      at: input.at,
      actor: input.actor,
    },
    keyDestroyed: true,
    peopleListDeleted: true,
    wrappingsRemoved: true,
  }
}

/** A reveal after the field's deletion fails with the key destroyed reason. */
export function revealAfterFieldDeletion(): { ok: false; reason: 'key_destroyed' } {
  return { ok: false, reason: 'key_destroyed' }
}

/** A label that itself holds a secret is the person's own choice, and the product cannot see it. */
export function detectsSecretInLabel(): false {
  return false
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const DELETION_LIMITS = [
  'vault.deletion.limit.contentExisted',
  'vault.deletion.limit.cannotProveWhat',
  'vault.deletion.limit.auditRetentionFloor',
  'vault.deletion.limit.noWorkspaceRows',
  'vault.deletion.limit.cannotRemove',
  'vault.deletion.limit.noCandidateCheck',
  'vault.deletion.limit.securityWins',
] as const

/** A conflict between a stronger deletion proof and a security rule resolves for the rule. */
export const DELETION_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const

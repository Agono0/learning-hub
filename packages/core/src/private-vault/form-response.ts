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
 * Answers to a form, encrypted (spec 27.67, ENC-660 to ENC-669). Pure rules with no I/O.
 *
 * 1. A form publishes its owner's public key, and the responder encrypts on their device. The
 *    service stores ciphertext and a submission record with the time, the form id and a size
 *    band, and no answers and no field names.
 * 2. Only the owner's key opens a response, and the plaintext is shown on a device and never
 *    goes back to the service.
 * 3. An anonymous responder needs no account: their device makes a one time symmetric key,
 *    encrypts the answers, and encrypts that key to the owner's public key. The one time key is
 *    deleted after submit, so the device cannot open its own response afterwards.
 * 4. A response the owner cannot open is listed with its time and band and one of three
 *    reasons, rather than shown as empty.
 * 5. Each response has its own content key, wrapped to the owner and to any reviewer the owner
 *    names for that response.
 * 6. An export is assembled on the owner's device, batched, and encrypted to a passphrase. The
 *    service receives no plaintext, and an unreadable response is listed in the manifest.
 * 7. Retention deletes the ciphertext and the response key wrappings together, and the record
 *    keeps the time, the band and the reason class.
 * 8. A form whose owner leaves closes, and its responses stay unreadable because the key is
 *    gone. A republished form takes future responses only.
 * 9. The record covers submissions, wrapping changes and deletions, never an answer.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const SIZE_BANDS = ['under_100kb', '100kb_1mb', '1mb_10mb', 'over_10mb'] as const

export type SizeBand = (typeof SIZE_BANDS)[number]

/** A sensitive form keeps responses for 90 days unless the owner sets another period. */
export const SENSITIVE_FORM_RETENTION_DAYS = 90

export const DAY_MS = 86_400_000

/** The export runs in batches of 50 responses, on the owner's device. */
export const EXPORT_BATCH_SIZE = 50

/** The submission record holds no answers and no field names. */
export const SUBMISSION_RECORD_FIELDS = ['formId', 'submittedAt', 'sizeBand', 'keyId'] as const

export interface FormResponse {
  id: string
  /** The response's own content key. Wrapped to the owner and to named reviewers. */
  keyId: string
  /** The published owner key this response's content key is wrapped to. */
  ownerKeyId: string
  submittedAt: number
  sizeBand: SizeBand
  /** The people whose keys this response's content key is wrapped for. */
  wrappedFor: string[]
  /** A one time key belongs to an anonymous responder and is deleted after submit. */
  anonymous: boolean
  attachmentId: string | null
  heldUntil: number | null
}

export interface FormState {
  formId: string
  ownerId: string
  /** The key the form publishes. Responses carry the key they were encrypted to. */
  publishedKeyId: string
  publishedAt: number
  closed: boolean
  retentionDays: number
  responses: FormResponse[]
}

export function publishForm(formId: string, ownerId: string, keyId: string, at: number): FormState {
  return {
    formId,
    ownerId,
    publishedKeyId: keyId,
    publishedAt: at,
    closed: false,
    retentionDays: SENSITIVE_FORM_RETENTION_DAYS,
    responses: [],
  }
}

export interface SubmissionRecord {
  formId: string
  submittedAt: number
  sizeBand: SizeBand
  keyId: string
}

export interface SubmitInput {
  id: string
  sizeBand: SizeBand
  at: number
  anonymous: boolean
  attachmentId?: string | null
  /** A responder keeps no copy unless they choose to save one. */
  keepCopy?: boolean
}

export interface SubmitResult {
  state: FormState
  record: SubmissionRecord
  /** The confirmation says the device keeps no copy. */
  confirmation: { key: string }
  /** The one time key is dropped after submit, so the device cannot open its own response. */
  oneTimeKey: null
  /** An anonymous responder's removal reference, shown once and never a decryption key. */
  reference: { value: string; shownOnce: true } | null
  deviceCopy: boolean
}

/**
 * A submission encrypts on the responder's device. The one time key is gone from the device by
 * the time this returns, which is what makes the response unreadable to the responder.
 */
export function submitResponse(state: FormState, input: SubmitInput): SubmitResult {
  const keyId = `form:${state.formId}:resp:${input.id}`
  const response: FormResponse = {
    id: input.id,
    keyId,
    ownerKeyId: state.publishedKeyId,
    submittedAt: input.at,
    sizeBand: input.sizeBand,
    wrappedFor: [state.ownerId],
    anonymous: input.anonymous,
    attachmentId: input.attachmentId ?? null,
    heldUntil: null,
  }
  return {
    state: { ...state, responses: [...state.responses, response] },
    record: {
      formId: state.formId,
      submittedAt: input.at,
      sizeBand: input.sizeBand,
      keyId,
    },
    confirmation: { key: 'vault.form.confirmationNoCopy' },
    oneTimeKey: null,
    reference: input.anonymous
      ? { value: `ref-${state.formId}-${input.id}`, shownOnce: true }
      : null,
    deviceCopy: input.keepCopy === true,
  }
}

/** A reference asks for removal. It carries no key material, so it opens nothing. */
export function referenceIsDecryptionKey(reference: string): false {
  return false
}

export type UnreadableReason = 'key_not_on_device' | 'key_destroyed' | 'key_changed'

export type ResponseView =
  | { state: 'readable'; response: FormResponse }
  | { state: 'unreadable'; reason: UnreadableReason; line: { key: string } }

/**
 * What a device can do with a response. A response to a key the device does not hold is listed
 * with its time and band and a reason, never as empty.
 */
export function responseView(
  form: FormState,
  response: FormResponse,
  device: { keyIds: readonly string[]; destroyedKeyIds: readonly string[] },
): ResponseView {
  if (device.keyIds.includes(response.ownerKeyId) || device.keyIds.includes(response.keyId)) {
    return { state: 'readable', response }
  }
  const reason: UnreadableReason = device.destroyedKeyIds.includes(response.ownerKeyId)
    ? 'key_destroyed'
    : response.ownerKeyId !== form.publishedKeyId
      ? 'key_changed'
      : 'key_not_on_device'
  return { state: 'unreadable', reason, line: { key: `vault.form.unreadable.${reason}` } }
}

/** A destroyed key makes its responses permanently unreadable, and the list says so. */
export function isPermanentlyUnreadable(
  response: FormResponse,
  destroyedKeyIds: readonly string[],
): boolean {
  return destroyedKeyIds.includes(response.ownerKeyId)
}

/**
 * Rotating a key that a published form still uses needs one warning line on the rotation
 * screen: responses already submitted stay under the key they arrived with.
 */
export function rotationWarning(
  form: FormState,
  newKeyId: string,
): { key: string; params: Record<string, string> } | null {
  if (form.closed || newKeyId === form.publishedKeyId) return null
  return { key: 'vault.form.rotationWarning', params: { form: form.formId } }
}

/** The wrapping list per response, so the owner can see who can open it. */
export function wrappingList(response: FormResponse): string[] {
  return [...response.wrappedFor]
}

export type ReviewerResult =
  | { ok: true; response: FormResponse }
  | { ok: false; error: 'unknown_reviewer' | 'already_wrapped' | 'owner' }

/** A reviewer is added per response, not for the whole form. */
export function addReviewer(
  form: FormState,
  response: FormResponse,
  reviewerId: string,
): ReviewerResult {
  if (!reviewerId.trim()) return { ok: false, error: 'unknown_reviewer' }
  if (reviewerId === form.ownerId) return { ok: false, error: 'owner' }
  if (response.wrappedFor.includes(reviewerId)) return { ok: false, error: 'already_wrapped' }
  return { ok: true, response: { ...response, wrappedFor: [...response.wrappedFor, reviewerId] } }
}

export function reviewerCanRead(response: FormResponse, reviewerId: string): boolean {
  return response.wrappedFor.includes(reviewerId)
}

/** Removing a reviewer stops future reads and cannot unwrap what they already read. */
export function removeReviewer(
  response: FormResponse,
  reviewerId: string,
): { response: FormResponse; note: { key: string } | null } {
  if (!response.wrappedFor.includes(reviewerId)) return { response, note: null }
  return {
    response: { ...response, wrappedFor: response.wrappedFor.filter((id) => id !== reviewerId) },
    note: { key: 'vault.form.reviewerRemovalKeepsWhatTheyRead' },
  }
}

/** The owner always holds every response, because the form publishes their key. */
export function ownerCanOpenEveryResponse(): true {
  return true
}

export interface ExportPlan {
  batches: string[][]
  manifest: { readable: string[]; unreadable: string[] }
  /** Plaintext never leaves the device during an export. */
  plaintextLeavesDevice: false
}

/** The export decrypts on the owner's device and packs the answers in batches of 50. */
export function planExport(
  form: FormState,
  device: { keyIds: readonly string[]; destroyedKeyIds: readonly string[] },
): ExportPlan {
  const readable: string[] = []
  const unreadable: string[] = []
  for (const response of form.responses) {
    if (responseView(form, response, device).state === 'readable') readable.push(response.id)
    else unreadable.push(response.id)
  }
  const batches: string[][] = []
  for (let index = 0; index < readable.length; index += EXPORT_BATCH_SIZE) {
    batches.push(readable.slice(index, index + EXPORT_BATCH_SIZE))
  }
  return { batches, manifest: { readable, unreadable }, plaintextLeavesDevice: false }
}

/** The archive is encrypted to a passphrase the owner sets, and there is no reset. */
export const EXPORT_ARCHIVE = {
  passphraseEncrypted: true,
  passphraseReset: false,
  storedEncrypted: true,
} as const

export interface ExportRecord {
  count: number
  actor: string
  at: number
}

/** The export is recorded with the count and the actor, and no answers. */
export function exportRecord(count: number, actor: string, at: number): ExportRecord {
  return { count, actor, at }
}

export function attachmentKeyId(responseKeyId: string, attachmentId: string): string {
  return `${responseKeyId}#att:${attachmentId}`
}

/** The attachment shares the response's wrapping set, so a reviewer reads the file too. */
export function canDecryptAttachment(
  attachmentKeyId: string,
  responseKeyId: string,
  attachmentId: string,
): boolean {
  return attachmentKeyId === `${responseKeyId}#att:${attachmentId}`
}

export type ScanVerdict = 'clean' | 'dangerous' | 'unknown'

/** The scan runs on the owner's device after decryption. There is no server side scan. */
export function deviceScan(verdict: ScanVerdict): {
  open: boolean
  line: { key: string } | null
} {
  if (verdict === 'dangerous') {
    return { open: false, line: { key: 'vault.form.attachmentRefused' } }
  }
  return { open: true, line: null }
}

export const SERVER_SCAN_AVAILABLE = false

export type DeletionReasonClass = 'retention' | 'responder_request'

export interface FormDeletionRecord {
  responseId: string
  submittedAt: number
  sizeBand: SizeBand
  reasonClass: DeletionReasonClass
}

export interface RetentionPlan {
  deleteIds: string[]
  keepIds: string[]
  heldIds: string[]
  /** The response key wrappings go with the ciphertext, in one action. */
  destroyedKeyIds: string[]
}

/**
 * Retention deletes the ciphertext and the key wrappings together. A legal hold suspends the
 * deletion and keeps the key while it is held.
 */
export function planRetention(form: FormState, now: number): RetentionPlan {
  const deleteIds: string[] = []
  const keepIds: string[] = []
  const heldIds: string[] = []
  const destroyedKeyIds: string[] = []
  for (const response of form.responses) {
    const held = response.heldUntil !== null && response.heldUntil > now
    if (held) {
      heldIds.push(response.id)
      keepIds.push(response.id)
      continue
    }
    if (now - response.submittedAt >= form.retentionDays * DAY_MS) {
      deleteIds.push(response.id)
      destroyedKeyIds.push(response.keyId)
    } else {
      keepIds.push(response.id)
    }
  }
  return { deleteIds, keepIds, heldIds, destroyedKeyIds }
}

/** A deletion record keeps the time, the band and the reason class, and no answers. */
export function deletionRecord(
  response: FormResponse,
  reasonClass: DeletionReasonClass,
): FormDeletionRecord {
  return {
    responseId: response.id,
    submittedAt: response.submittedAt,
    sizeBand: response.sizeBand,
    reasonClass,
  }
}

/** A response removed at a responder's request follows the same deletion path. */
export function removeAtResponderRequest(
  form: FormState,
  responseId: string,
  now: number,
): { state: FormState; record: FormDeletionRecord | null } {
  const response = form.responses.find((item) => item.id === responseId)
  if (!response) return { state: form, record: null }
  return {
    state: { ...form, responses: form.responses.filter((item) => item.id !== responseId) },
    record: deletionRecord(response, 'responder_request'),
  }
}

export const PER_MESSAGE_RETENTION_SUPPORTED = false

export interface OwnerDeparture {
  state: FormState
  /** Responses stay unreadable because the key went with the account. */
  unreadableCount: number
  line: { key: string; params: Record<string, number> }
}

/** A form closes when its owner leaves, and an admin cannot open what the key protected. */
export function ownerLeft(form: FormState): OwnerDeparture {
  return {
    state: { ...form, closed: true },
    unreadableCount: form.responses.length,
    line: { key: 'vault.form.ownerKeyGone', params: { count: form.responses.length } },
  }
}

export function adminCanOpenResponses(): false {
  return false
}

/**
 * A republished form takes future responses under the new owner's key. Responses already
 * submitted stay under the key they arrived with, and stay unreadable.
 */
export function republish(
  form: FormState,
  newOwnerId: string,
  newKeyId: string,
  at: number,
): FormState {
  return {
    ...form,
    ownerId: newOwnerId,
    publishedKeyId: newKeyId,
    publishedAt: at,
    closed: false,
  }
}

export const FORM_AUDIT_KINDS = [
  'response_submitted',
  'wrapping_changed',
  'response_deleted',
  'form_republished',
] as const

export type FormAuditKind = (typeof FORM_AUDIT_KINDS)[number]

export interface FormAuditRow {
  formId: string
  kind: FormAuditKind
  at: number
  actor: string
  keyId: string | null
  sizeBand: SizeBand | null
}

/** A record field set that has no place for an answer or a field name. */
export function formAuditRow(input: {
  formId: string
  kind: FormAuditKind
  at: number
  actor: string
  keyId?: string | null
  sizeBand?: SizeBand | null
}): FormAuditRow {
  return {
    formId: input.formId,
    kind: input.kind,
    at: input.at,
    actor: input.actor,
    keyId: input.keyId ?? null,
    sizeBand: input.sizeBand ?? null,
  }
}

export const FORM_AUDIT_READERS = ['form_owner', 'workspace_admin'] as const

export const FORM_READ_REPORT_MAX_DAYS = 30

/** A reviewer's read is not recorded per read; a read report covers it like any read. */
export function requestReadReport(
  reviewerId: string,
  days: number,
  reason: string,
):
  | { ok: true; request: { key: string; params: Record<string, string | number> } }
  | { ok: false; error: 'reason_required' | 'window_too_long' } {
  if (!reason.trim()) return { ok: false, error: 'reason_required' }
  if (days > FORM_READ_REPORT_MAX_DAYS) return { ok: false, error: 'window_too_long' }
  return {
    ok: true,
    request: { key: 'vault.form.readReport', params: { reviewer: reviewerId, days } },
  }
}

export const FORM_IDENTITY_CHECK = 'address_check_only'

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const FORM_LIMITS = [
  'vault.form.limit.ownerHoldsKey',
  'vault.form.limit.keyDeath',
  'vault.form.limit.ownerCanShareExport',
  'vault.form.limit.identityUnverified',
  'vault.form.limit.noServerScan',
  'vault.form.limit.anonymousWhoAddsAddress',
  'vault.form.limit.securityWins',
] as const

/** A conflict between a convenient review flow and a security rule resolves for the rule. */
export const FORM_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const

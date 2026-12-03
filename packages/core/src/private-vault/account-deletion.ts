/**
 * When a person deletes their account (spec 27.65, ENC-640..649).
 *
 * Deleting an account destroys the account's keys after its content is
 * transferred or deleted, and the order is content, then keys, then closure. It
 * cannot reach a device that never connects, and it cannot delete a workspace
 * the person is the only owner of. These functions take the flow state as input.
 */

export const ACCOUNT_DELETION_LIMITS = [
  'cannotReachADeviceThatNeverConnects',
  'cannotRemoveWorkspaceContentTheWorkspaceKeeps',
  'cannotRemoveAuditRowsTheWorkspaceOrTheLawRequires',
  'cannotRecoverAnythingAfterKeyDestruction',
  'cannotBeUndone',
  'cannotDeleteAWorkspaceThePersonIsTheOnlyOwnerOf',
] as const

export const DELETION_APPROVAL_DEFAULT_DAYS = 30
export const CLOSURE_ALERT_HOURS = 24

export function accountDeletionLimits(): readonly string[] {
  return ACCOUNT_DELETION_LIMITS
}

/** ENC-640: the order of the flow. */
export function accountDeletionFlow(input: { legalHoldOnOwnedContent: boolean }): {
  steps: readonly string[]
  accountKeys: readonly string[]
  listsWorkspacesBeforeConfirming: true
  irreversible: true
  requiresATypedWord: true
  pausedByALegalHold: boolean
  recordedInTheAccountAuditExport: true
  noAccountKeySurvives: true
} {
  return {
    steps: ['confirm', 'listWhatWillBeLost', 'transferOrDelete', 'destroyKeys', 'closeAccount'],
    accountKeys: ['personalVaultKey', 'recoveryRoute', 'everyDeviceWrapping'],
    listsWorkspacesBeforeConfirming: true,
    irreversible: true,
    requiresATypedWord: true,
    pausedByALegalHold: input.legalHoldOnOwnedContent,
    recordedInTheAccountAuditExport: true,
    noAccountKeySurvives: true,
  }
}

/** ENC-641: personal content goes, workspace content stays. */
export function ownedContent(input: {
  inAWorkspace: boolean
  referencedByOthers: number
  ownerAgreedToDelete: boolean
}): {
  deletedWithTheAccount: boolean
  transferredToTheWorkspace: boolean
  survives: boolean
  needsTheWorkspaceOwnersAgreement: boolean
  changesAnyShare: false
  changesTheOwnerField: boolean
} {
  const needsAgreement = input.inAWorkspace && input.referencedByOthers > 0
  return {
    deletedWithTheAccount: !input.inAWorkspace,
    transferredToTheWorkspace: input.inAWorkspace,
    survives: input.inAWorkspace,
    needsTheWorkspaceOwnersAgreement: needsAgreement,
    changesAnyShare: false,
    changesTheOwnerField: input.inAWorkspace,
  }
}

/** ENC-642: a device that never connects keeps what it cached. */
export function deviceThatNeverConnects(input: { deviceAcknowledged: boolean }): {
  keepsItsCachedContent: boolean
  refreshTokensRevokedAtDeletion: true
  canFetchNewContent: false
  confirmationSaysSo: true
  listedInTheDeletionRecord: boolean
  canQueueAWipeBeforeDeleting: true
} {
  return {
    keepsItsCachedContent: !input.deviceAcknowledged,
    refreshTokensRevokedAtDeletion: true,
    canFetchNewContent: false,
    confirmationSaysSo: true,
    listedInTheDeletionRecord: !input.deviceAcknowledged,
    canQueueAWipeBeforeDeleting: true,
  }
}

/** ENC-643: the recovery route dies with the account. */
export function recoveryRouteAfterDeletion(): {
  destroyedWithTheAccountKeys: true
  recoveryAttemptFailsAtTheAddressCheck: true
  addressKeptOnASuppressionList: true
  suppressionHoldsTheAddressHashAndTime: true
  newAccountStartsEmpty: true
  inheritsAnything: false
} {
  return {
    destroyedWithTheAccountKeys: true,
    recoveryAttemptFailsAtTheAddressCheck: true,
    addressKeptOnASuppressionList: true,
    suppressionHoldsTheAddressHashAndTime: true,
    newAccountStartsEmpty: true,
    inheritsAnything: false,
  }
}

/** ENC-644: the only owner of a workspace cannot delete the account yet. */
export function soleOwner(input: { workspacesWhereThePersonIsTheOnlyOwner: number }): {
  refused: boolean
  namesTheWorkspaces: boolean
  offersSuccession: boolean
  workspaceWithoutOtherMembersMustBeDeletedFirst: boolean
  deletesAWorkspaceImplicitly: false
} {
  return {
    refused: input.workspacesWhereThePersonIsTheOnlyOwner > 0,
    namesTheWorkspaces: input.workspacesWhereThePersonIsTheOnlyOwner > 0,
    offersSuccession: input.workspacesWhereThePersonIsTheOnlyOwner > 0,
    workspaceWithoutOtherMembersMustBeDeletedFirst:
      input.workspacesWhereThePersonIsTheOnlyOwner > 0,
    deletesAWorkspaceImplicitly: false,
  }
}

/** ENC-645: a workspace approval that waits rather than blocks. */
export function workspaceApproval(input: {
  approvalRequired: boolean
  approved: boolean
  daysWaited: number
  refusals: number
}): {
  waits: boolean
  proceeds: boolean
  defaultDays: number
  refusalCanBlockForever: false
  restartsTheClockOnce: boolean
  toldWhoMustApprove: boolean
} {
  const waited = input.daysWaited >= DELETION_APPROVAL_DEFAULT_DAYS
  const restarted = input.refusals === 1
  return {
    waits: input.approvalRequired && !input.approved && !waited,
    proceeds: !input.approvalRequired || input.approved || (waited && !restarted),
    defaultDays: DELETION_APPROVAL_DEFAULT_DAYS,
    refusalCanBlockForever: false,
    restartsTheClockOnce: restarted,
    toldWhoMustApprove: input.approvalRequired,
  }
}

/** ENC-646: the export is the only copy the person will have. */
export function exportBeforeClosing(input: { exportDeclined: boolean; exportComplete: boolean }): {
  offeredAtTheStart: true
  generatedBeforeAnyKeyIsDestroyed: true
  encryptedWithAPassphraseTheProductDoesNotKeep: true
  includesWorkspaceItemsOnlyWhereAllowed: true
  keysDestroyed: boolean
  decliningIsRecorded: boolean
  passphraseReset: false
} {
  return {
    offeredAtTheStart: true,
    generatedBeforeAnyKeyIsDestroyed: true,
    encryptedWithAPassphraseTheProductDoesNotKeep: true,
    includesWorkspaceItemsOnlyWhereAllowed: true,
    keysDestroyed: input.exportDeclined || input.exportComplete,
    decliningIsRecorded: input.exportDeclined,
    passphraseReset: false,
  }
}

/** ENC-647: an investigation record survives the account. */
export function deletionDuringAnIncident(input: { underInvestigation: boolean }): {
  deletionAllowed: boolean
  investigationRecordSurvives: boolean
  evidenceEncryptedToTheWorkspaceKey: boolean
  personToldARecordExists: boolean
  recordsLinkedByAccountId: boolean
  subjectToTheWorkspacesRetention: boolean
} {
  return {
    deletionAllowed: true,
    investigationRecordSurvives: input.underInvestigation,
    evidenceEncryptedToTheWorkspaceKey: input.underInvestigation,
    personToldARecordExists: input.underInvestigation,
    recordsLinkedByAccountId: input.underInvestigation,
    subjectToTheWorkspacesRetention: input.underInvestigation,
  }
}

/** ENC-648: a failure after the keys are gone still closes. */
export function deletionAfterKeyDestruction(input: { hoursFailing: number }): {
  state: 'closedPending'
  retryNeedsAKey: false
  retryCompletesTheClosure: true
  personToldTheAccountIsClosed: true
  anyContentStillReadable: false
  operatorAlertAfterHours: number
} {
  return {
    state: 'closedPending',
    retryNeedsAKey: false,
    retryCompletesTheClosure: true,
    personToldTheAccountIsClosed: true,
    anyContentStillReadable: false,
    operatorAlertAfterHours: input.hoursFailing >= CLOSURE_ALERT_HOURS ? CLOSURE_ALERT_HOURS : 0,
  }
}
 * When a person deletes their account (spec 27.65, ENC-640 to ENC-649). Pure rules, no I/O.
 *
 * 1. The flow is: confirm, list what will be lost, transfer or delete owned content, destroy the
 *    account keys, close the account. The order matters, and the confirmation is irreversible
 *    with a typed word.
 * 2. The account keys are the personal vault key, the recovery route and every device wrapping.
 *    No account key survives the flow.
 * 3. Content owned alone is deleted; content in a workspace becomes the workspace's, and the
 *    person can ask to delete the workspace items they created, with a reference count.
 * 4. A device that never connects keeps its cached content, so the refresh tokens are revoked at
 *    deletion and the confirmation says what that device still holds.
 * 5. The recovery route dies with the account, the address goes on a suppression list as a hash,
 *    and a new account with the same address starts empty.
 * 6. Deletion is blocked while the person is the only owner of a workspace, and the succession
 *    path is offered first.
 * 7. A workspace can require approval for a member's deletion: the deletion waits, and proceeds
 *    after thirty days if nobody decides.
 * 8. The person gets an encrypted export before any key is destroyed, and the export is the only
 *    copy they will have.
 * 9. An investigation's records belong to the workspace, so they survive the account's deletion.
 * 10. A failure after key destruction leaves a closed pending account, and the retry needs no key.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const DAY_MS = 86_400_000

/** The flow, in order. Keys go before closure, and content goes before keys. */
export const DELETION_STEPS = [
  'confirm',
  'list_losses',
  'transfer_or_delete',
  'destroy_keys',
  'close_account',
] as const

export type DeletionStep = (typeof DELETION_STEPS)[number]

/** The account keys, all of which are destroyed by the flow. */
export const ACCOUNT_KEYS = ['personal_vault_key', 'recovery_route', 'device_wrappings'] as const

/** The word a person types to confirm, since the flow cannot be undone. */
export const CONFIRM_WORD = 'DELETE'

export interface WorkspaceEffect {
  workspaceId: string
  /** What happens in that workspace, shown before the person confirms. */
  effect:
    | 'items_transferred'
    | 'items_deleted_on_request'
    | 'workspace_deleted_first'
    | 'approval_required'
  itemCount: number
}

export interface DeletionPlan {
  steps: DeletionStep[]
  irreversible: true
  confirmWord: string
  workspaces: WorkspaceEffect[]
  keysDestroyed: string[]
}

/** The confirmation lists the workspaces and what happens in each before the person confirms. */
export function deletionPlan(workspaces: readonly WorkspaceEffect[]): DeletionPlan {
  return {
    steps: [...DELETION_STEPS],
    irreversible: true,
    confirmWord: CONFIRM_WORD,
    workspaces: [...workspaces],
    keysDestroyed: [...ACCOUNT_KEYS],
  }
}

/** No account key survives the flow. */
export function accountKeySurvives(): false {
  return false
}

/** A hold on content the person owns pauses the deletion and names the hold. */
export function holdPausesDeletion(holdReference: string | null): {
  paused: boolean
  line: { key: string; params: Record<string, string> } | null
} {
  if (!holdReference) return { paused: false, line: null }
  return {
    paused: true,
    line: { key: 'vault.account.pausedByHold', params: { hold: holdReference } },
  }
}

/** The audit export reaches the person before the account closes. */
export function auditExportBeforeClose(): true {
  return true
}

export interface OwnedContent {
  personalItemIds: string[]
  workspaceItems: { itemId: string; workspaceId: string; referencedBy: number }[]
  /** The workspaces where the person asked to delete the items they created. */
  deleteRequestedWorkspaceIds: string[]
  workspaceOwnerAgrees: boolean
}

export interface ContentOutcome {
  deletedPersonal: string[]
  transferred: string[]
  deleteRequested: string[]
  refusedDeletion: { itemId: string; reason: 'owner_agreement' }[]
}

/**
 * Personal items are deleted with the account and workspace items are transferred, unless the
 * person asked to delete them and the owner agrees where others reference them.
 */
export function planContent(content: OwnedContent): ContentOutcome {
  const deletedPersonal = [...content.personalItemIds]
  const transferred: string[] = []
  const deleteRequested: string[] = []
  const refusedDeletion: { itemId: string; reason: 'owner_agreement' }[] = []
  for (const item of content.workspaceItems) {
    const wantsDeleted = content.deleteRequestedWorkspaceIds.includes(item.workspaceId)
    if (!wantsDeleted) {
      transferred.push(item.itemId)
      continue
    }
    if (item.referencedBy > 0 && !content.workspaceOwnerAgrees) {
      refusedDeletion.push({ itemId: item.itemId, reason: 'owner_agreement' })
      transferred.push(item.itemId)
      continue
    }
    deleteRequested.push(item.itemId)
  }
  return { deletedPersonal, transferred, deleteRequested, refusedDeletion }
}

/** A transfer changes the owner field, is recorded, and changes no share. */
export function transferRecord(
  itemId: string,
  from: string,
  workspaceId: string,
  at: number,
): {
  itemId: string
  from: string
  toWorkspace: string
  at: number
  sharesChanged: false
} {
  return { itemId, from, toWorkspace: workspaceId, at, sharesChanged: false }
}

export interface DeviceAtDeletion {
  deviceId: string
  ownedByPerson: boolean
  acknowledged: boolean
}

/** The refresh tokens are revoked at deletion, not when a wipe is delivered. */
export function tokenRevokedAt(): 'deletion' {
  return 'deletion'
}

/** A device that never connects keeps its cached content, and the confirmation says so. */
export function deviceKeepsCacheUntilWipe(): true {
  return true
}

/** The person can queue wipes before deleting, and the queue runs as usual. */
export function queuedWipe(deviceId: string): { queued: true; deviceId: string } {
  return { queued: true, deviceId }
}

/** The record lists unanswered devices, without names the person does not own. */
export function unansweredDevices(devices: readonly DeviceAtDeletion[]): string[] {
  return devices
    .filter((device) => !device.acknowledged && device.ownedByPerson)
    .map((device) => device.deviceId)
}

/** A recovery attempt after deletion fails because the account no longer exists. */
export function recoveryAfterDeletion(): {
  ok: false
  reason: 'no_account'
  createsAccount: false
} {
  return { ok: false, reason: 'no_account', createsAccount: false }
}

export interface SuppressionEntry {
  addressHash: string
  at: number
  /** The list holds no name. */
  name: null
}

/** The address goes on a suppression list as a hash, so a new account inherits nothing. */
export function suppressionEntry(addressHash: string, at: number): SuppressionEntry {
  return { addressHash, at, name: null }
}

/** A new account with the same address starts empty, and signup says so. */
export function newAccountStartsEmpty(): true {
  return true
}

export function suppressionRetentionDays(auditRetentionDays: number): number {
  return auditRetentionDays
}

export interface OnlyOwnerBlock {
  blocked: boolean
  workspaces: string[]
  line: { key: string } | null
}

/** Deletion is blocked while the person is the only owner of a workspace. */
export function onlyOwnerBlock(
  workspaces: readonly {
    workspaceId: string
    ownerIds: readonly string[]
    personId: string
    memberCount: number
  }[],
): OnlyOwnerBlock {
  const soleOwned = workspaces.filter(
    (workspace) => workspace.ownerIds.length === 1 && workspace.ownerIds[0] === workspace.personId,
  )
  if (soleOwned.length === 0) return { blocked: false, workspaces: [], line: null }
  return {
    blocked: true,
    workspaces: soleOwned.map((workspace) => workspace.workspaceId),
    line: { key: 'vault.account.soleOwner' },
  }
}

/** Succession transfers ownership to a named person, who must accept. */
export function succession(
  workspaceId: string,
  toPerson: string,
): {
  workspaceId: string
  toPerson: string
  requiresAcceptance: true
} {
  return { workspaceId, toPerson, requiresAcceptance: true }
}

/** A workspace with no other member must be deleted first, not handed over. */
export function workspaceWithNoOtherMember(): { mustDeleteWorkspaceFirst: true } {
  return { mustDeleteWorkspaceFirst: true }
}

/** The default approval window, after which the deletion proceeds anyway. */
export const APPROVAL_DEFAULT_DAYS = 30

/** A workspace sets the role level at which its approval is required. */
export function approvalRequired(roleLevel: number, thresholdLevel: number): boolean {
  return roleLevel >= thresholdLevel
}

export interface ApprovalState {
  done: boolean
  waitingFor: string[]
}

/** Approval is by the owner and a second admin, and the person is told who must approve. */
export function approvalState(
  approvals: readonly string[],
  needed: readonly string[],
): ApprovalState {
  const waitingFor = needed.filter((role) => !approvals.includes(role))
  return { done: waitingFor.length === 0, waitingFor }
}

/** The clock runs from the request, and a refusal restarts it once. */
export function approvalDeadline(requestedAt: number, refusals: number): number {
  const windows = refusals > 0 ? 2 : 1
  return requestedAt + windows * APPROVAL_DEFAULT_DAYS * DAY_MS
}

/** A person can always leave a workspace and then delete the account. */
export function canLeaveThenDelete(): true {
  return true
}

/** The export is offered at the start, before any key is destroyed. */
export function exportOfferedFirst(): true {
  return true
}

export type ExportState = 'completed' | 'declined' | 'pending'

/** No key is destroyed until the export completes or the person declines. */
export function keysMayBeDestroyed(exportState: ExportState): boolean {
  return exportState !== 'pending'
}

/** Declining the export is recorded, and the confirmation says the content will be lost. */
export function declineExport(): { recorded: true; warning: { key: string } } {
  return { recorded: true, warning: { key: 'vault.account.exportDeclinedLosesContent' } }
}

/** An investigation's records belong to the workspace, so they survive the account's deletion. */
export function investigationSurvives(): true {
  return true
}

/** Evidence copies were made before deletion and are encrypted to the workspace key. */
export function evidenceUnderWorkspaceKey(): true {
  return true
}

/** The deletion record and the investigation record are linked by the account id. */
export function linkedBy(): 'accountId' {
  return 'accountId'
}

/** The person is told an investigation record exists and will be kept, without its contents. */
export function investigationNotice(): { key: string; contents: null } {
  return { key: 'vault.account.investigationRecordKept', contents: null }
}

export interface ClosedPending {
  state: 'closed_pending'
  readableContent: false
}

/** A failure after key destruction leaves a closed pending account with nothing readable. */
export function afterKeyDestructionFailure(): ClosedPending {
  return { state: 'closed_pending', readableContent: false }
}

/** The retry only finishes the closure, and it never needs a key. */
export function retryNeedsKey(): false {
  return false
}

/** A closure that keeps failing for a day raises an operator alert. */
export function closureAlert(hoursFailing: number): { alert: 'operators' | null } {
  return { alert: hoursFailing >= 24 ? 'operators' : null }
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const ACCOUNT_DELETION_LIMITS = [
  'vault.account.limit.deviceThatNeverConnects',
  'vault.account.limit.workspaceContent',
  'vault.account.limit.auditRowsRequired',
  'vault.account.limit.noRecovery',
  'vault.account.limit.irreversible',
  'vault.account.limit.soleOwnerWorkspace',
  'vault.account.limit.securityWins',
] as const

/** A conflict between a faster deletion and a security rule resolves for the security rule. */
export const ACCOUNT_DELETION_CONFLICT_RULE = {
  resolvesFor: 'security',
  recordedAs: 'decision',
} as const

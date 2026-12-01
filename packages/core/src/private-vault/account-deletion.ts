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

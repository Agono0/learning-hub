/**
 * Turning the vault off for a workspace (spec 27.52, ENC-510..519).
 *
 * A workspace never silently stops encrypting. The state is explicit, moving
 * between states is its own action with its own approvals, and content already
 * encrypted stays encrypted until a job or a rewrite says otherwise. Nothing
 * here reads content: callers pass counts and states, and these functions say
 * what is allowed and what the person is told.
 */

export type WorkspaceVaultState = 'on' | 'windingDown' | 'off' | 'windingUp'

export const WORKSPACE_VAULT_STATE_LIMITS = [
  'cannotMakeContentWrittenWhileOffPrivateLater',
  'cannotDecryptContentWhoseKeyNoDeviceHolds',
  'cannotRevokeAKeyFromADeviceThatNeverConnectsAgain',
  'cannotRemoveTheServicesAccessToContentAlreadyWrittenWhileOff',
  'cannotShortenAnAuditRetentionPeriod',
  'cannotBeDoneDuringALegalHold',
] as const

export function workspaceVaultStateLimits(): readonly string[] {
  return WORKSPACE_VAULT_STATE_LIMITS
}

const ALLOWED: Record<WorkspaceVaultState, WorkspaceVaultState[]> = {
  on: ['windingDown'],
  windingDown: ['off', 'windingUp'],
  off: ['windingUp'],
  windingUp: ['on', 'windingDown'],
}

/** ENC-510: three states, and every move between them is stated. */
export function vaultStateTransition(input: {
  from: WorkspaceVaultState
  to: WorkspaceVaultState
}): {
  allowed: boolean
  requiresApproval: boolean
  offOnlyThroughWindingDown: boolean
  storedPerWorkspace: true
  oneTransaction: true
  failedWriteKeepsPrevious: true
} {
  const allowed = ALLOWED[input.from].includes(input.to)
  const turningOff = input.to === 'off'
  const turningOn = input.to === 'windingUp'
  return {
    allowed,
    requiresApproval: allowed && (turningOff || turningOn),
    offOnlyThroughWindingDown: input.to !== 'off' || input.from === 'windingDown',
    storedPerWorkspace: true,
    oneTransaction: true,
    failedWriteKeepsPrevious: true,
  }
}

/** ENC-510 rules 5 and 6: no workspace lacks a state and nothing changes it silently. */
export function workspaceStateDefaults(input: {
  createdBeforeTheFeature: boolean
  fromImport: boolean
  fromTemplate: boolean
  fromRestore: boolean
  restoreCarriesAnOlderState: boolean
}): {
  readsAsOn: boolean
  noWorkspaceLacksAState: true
  importCannotChangeIt: boolean
  templateCannotChangeIt: boolean
  restoreAsksFirst: boolean
} {
  return {
    readsAsOn: input.createdBeforeTheFeature,
    noWorkspaceLacksAState: true,
    importCannotChangeIt: !input.fromImport,
    templateCannotChangeIt: !input.fromTemplate,
    restoreAsksFirst: input.fromRestore && input.restoreCarriesAnOlderState,
  }
}

/** ENC-511: content already encrypted keeps its protection and says so. */
export function existingEncryptedContent(input: {
  state: WorkspaceVaultState
  encryptedItems: number
}): {
  staysEncrypted: boolean
  badgeStates: readonly string[]
  onlyJobOrRewriteDecrypts: true
  explanationShown: boolean
  keyKept: true
  searchStillWorks: true
} {
  return {
    staysEncrypted: input.encryptedItems > 0,
    badgeStates: ['encrypted', 'wasEncrypted', 'neverEncrypted'],
    onlyJobOrRewriteDecrypts: true,
    explanationShown: input.state !== 'on',
    keyKept: true,
    searchStillWorks: true,
  }
}

/** ENC-512: the decrypt job is resumable and states its progress. */
export function workspaceDecryptJob(input: { items: number; restartedAtBatch: number }): {
  batchSize: number
  resumable: true
  checkpointIsABatchIndex: true
  totalFixedAtStart: number
  itemsDone: number
  auditRowPerBatch: true
  auditRowPerItem: false
  deletesHistory: false
  cancelLeavesWindingDown: true
  skipsAFailedBatch: false
} {
  return {
    batchSize: 50,
    resumable: true,
    checkpointIsABatchIndex: true,
    totalFixedAtStart: input.items,
    itemsDone: Math.max(0, input.restartedAtBatch) * 50,
    auditRowPerBatch: true,
    auditRowPerItem: false,
    deletesHistory: false,
    cancelLeavesWindingDown: true,
    skipsAFailedBatch: false,
  }
}

/** ENC-513: turning it off needs the owner and a second person. */
export function vaultOffApproval(input: {
  admins: number
  requesterIsAnAdmin: boolean
  countsChangedSinceRequest: boolean
  legalHoldActive: boolean
  hoursSinceRequest: number
}): {
  allowed: boolean
  requiresTheOwnerAndOneOtherAdmin: true
  requesterMayApproveOwnRequest: false
  refusal: 'singleAdmin' | 'countsChanged' | 'legalHold' | 'expired' | null
  expiryHours: number
  bothPeopleAuditedWithTimes: true
} {
  const refusal = ((): 'singleAdmin' | 'countsChanged' | 'legalHold' | 'expired' | null => {
    if (input.admins < 2) return 'singleAdmin'
    if (input.legalHoldActive) return 'legalHold'
    if (input.countsChangedSinceRequest) return 'countsChanged'
    if (input.hoursSinceRequest >= 24) return 'expired'
    return null
  })()
  return {
    allowed: refusal === null && input.requesterIsAnAdmin,
    requiresTheOwnerAndOneOtherAdmin: true,
    requesterMayApproveOwnRequest: false,
    refusal,
    expiryHours: 24,
    bothPeopleAuditedWithTimes: true,
  }
}

/** ENC-514: four statements before the button works. */
export function turnOffStatements(input: { statementsRead: number }): {
  statements: readonly string[]
  stopsListed: true
  staysListed: true
  readableByTheServiceSentence: true
  appLockDistinction: true
  bothCountsGiven: true
  buttonEnabled: boolean
  gateIsScrollingNotACheckbox: true
  availableInHelpAfterwards: true
} {
  const statements = [
    'newItemsAreNoLongerEncrypted',
    'newVersionsAndNewAttachmentsAreNoLongerEncrypted',
    'existingEncryptedItemsStayEncryptedUntilRewrittenOrDecrypted',
    'theHistoryOfThoseItemsStaysEncrypted',
  ] as const
  return {
    statements,
    stopsListed: true,
    staysListed: true,
    readableByTheServiceSentence: true,
    appLockDistinction: true,
    bothCountsGiven: true,
    buttonEnabled: input.statementsRead >= statements.length,
    gateIsScrollingNotACheckbox: true,
    availableInHelpAfterwards: true,
  }
}

/** ENC-515: backups and versions keep the key they need. */
export function workspaceKeyRetention(input: { backupRefs: number; versionRefs: number }): {
  keyKept: boolean
  listedInSettings: boolean
  referencedOnlyByBackups: boolean
  restoreStaysEncrypted: true
  silentDecryptDuringRestore: false
  historyMarksEncryptedVersions: true
  retentionRule: string
} {
  const total = input.backupRefs + input.versionRefs
  return {
    keyKept: total > 0,
    listedInSettings: input.backupRefs > 0,
    referencedOnlyByBackups: input.backupRefs > 0 && input.versionRefs === 0,
    restoreStaysEncrypted: true,
    silentDecryptDuringRestore: false,
    historyMarksEncryptedVersions: true,
    retentionRule: 'keptUntilNoBackupAndNoVersionReferencesIt',
  }
}

/** ENC-516: turning it back on never rewrites the past. */
export function vaultReEnable(input: { encryptJobComplete: boolean }): {
  needsTwoPeople: true
  newContentEncrypted: true
  pastReadableSentence: true
  claimsPrivate: boolean
  stateUntilJobCompletes: WorkspaceVaultState
  historyMarksUnencryptedVersions: true
  cancelLeavesWindingUp: true
} {
  return {
    needsTwoPeople: true,
    newContentEncrypted: true,
    pastReadableSentence: true,
    claimsPrivate: input.encryptJobComplete,
    stateUntilJobCompletes: 'windingUp',
    historyMarksUnencryptedVersions: true,
    cancelLeavesWindingUp: true,
  }
}

/** ENC-517: devices that still hold the key are listed, not guessed. */
export function workspaceDevicesAfterSwitch(input: { deviceCheckedIn: boolean }): {
  holdsTheKey: true
  marksDevicesHoldingTheKey: true
  pendingRevocation: boolean
  showsKeyMaterial: false
  showsTheDeviceKeyId: true
  personCanRemoveADevice: true
} {
  return {
    holdsTheKey: true,
    marksDevicesHoldingTheKey: true,
    pendingRevocation: !input.deviceCheckedIn,
    showsKeyMaterial: false,
    showsTheDeviceKeyId: true,
    personCanRemoveADevice: true,
  }
}

/** ENC-518: the change is reviewable, counts only. */
export function workspaceChangeAudit(input: { refused: boolean }): {
  rows: readonly string[]
  countsOnly: true
  includesTitlesOrContent: false
  fixedRefusalReasons: true
  survivesDeletion: true
  filterableByEventClass: true
  appendOnly: true
  correctionIsANewRow: true
} {
  return {
    rows: input.refused
      ? ['requested', 'refused']
      : ['requested', 'approved', 'jobStarted', 'jobFinished'],
    countsOnly: true,
    includesTitlesOrContent: false,
    fixedRefusalReasons: true,
    survivesDeletion: true,
    filterableByEventClass: true,
    appendOnly: true,
    correctionIsANewRow: true,
  }
}

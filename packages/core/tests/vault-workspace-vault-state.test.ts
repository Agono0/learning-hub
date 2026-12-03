import { describe, expect, it } from 'vitest'
import {
  WORKSPACE_VAULT_STATE_LIMITS,
  existingEncryptedContent,
  turnOffStatements,
  vaultOffApproval,
  vaultReEnable,
  vaultStateTransition,
  workspaceChangeAudit,
  workspaceDecryptJob,
  workspaceDevicesAfterSwitch,
  workspaceKeyRetention,
  workspaceStateDefaults,
  workspaceVaultStateLimits,
} from '../src/private-vault'

describe('workspace vault state limits', () => {
  it('states the six things turning the vault off cannot promise', () => {
    expect(workspaceVaultStateLimits()).toEqual(WORKSPACE_VAULT_STATE_LIMITS)
    expect(WORKSPACE_VAULT_STATE_LIMITS.length).toBe(6)
    expect(WORKSPACE_VAULT_STATE_LIMITS).toContain('cannotBeDoneDuringALegalHold')
  })

  it('returns the same list on every call', () => {
    expect(workspaceVaultStateLimits()).toBe(WORKSPACE_VAULT_STATE_LIMITS)
  })
})

describe('vaultStateTransition', () => {
  it('reaches off only through winding down', () => {
    expect(vaultStateTransition({ from: 'on', to: 'windingDown' }).allowed).toBe(true)
    expect(vaultStateTransition({ from: 'windingDown', to: 'off' }).allowed).toBe(true)
    expect(vaultStateTransition({ from: 'on', to: 'off' }).allowed).toBe(false)
    expect(vaultStateTransition({ from: 'on', to: 'off' }).offOnlyThroughWindingDown).toBe(false)
  })

  it('winds up from off and returns to on from winding up', () => {
    expect(vaultStateTransition({ from: 'off', to: 'windingUp' }).allowed).toBe(true)
    expect(vaultStateTransition({ from: 'windingUp', to: 'on' }).allowed).toBe(true)
    expect(vaultStateTransition({ from: 'off', to: 'on' }).allowed).toBe(false)
  })

  it('needs approval for turning off and for turning on, and writes in one transaction', () => {
    expect(vaultStateTransition({ from: 'windingDown', to: 'off' }).requiresApproval).toBe(true)
    expect(vaultStateTransition({ from: 'off', to: 'windingUp' }).requiresApproval).toBe(true)
    expect(vaultStateTransition({ from: 'on', to: 'windingDown' }).requiresApproval).toBe(false)
    expect(vaultStateTransition({ from: 'on', to: 'windingDown' }).failedWriteKeepsPrevious).toBe(
      true,
    )
  })
})

describe('workspaceStateDefaults', () => {
  it('reads an older workspace as on and never leaves a workspace without a state', () => {
    const older = workspaceStateDefaults({
      createdBeforeTheFeature: true,
      fromImport: false,
      fromTemplate: false,
      fromRestore: false,
      restoreCarriesAnOlderState: false,
    })
    expect(older.readsAsOn).toBe(true)
    expect(older.noWorkspaceLacksAState).toBe(true)
    expect(older.restoreAsksFirst).toBe(false)
  })

  it('keeps import and template from changing the state and asks on a restore that carries one', () => {
    const restore = workspaceStateDefaults({
      createdBeforeTheFeature: false,
      fromImport: true,
      fromTemplate: true,
      fromRestore: true,
      restoreCarriesAnOlderState: true,
    })
    expect(restore.importCannotChangeIt).toBe(false)
    expect(restore.templateCannotChangeIt).toBe(false)
    expect(restore.restoreAsksFirst).toBe(true)
  })
})

describe('existingEncryptedContent', () => {
  it('keeps encrypted items encrypted and the key kept', () => {
    const content = existingEncryptedContent({ state: 'windingDown', encryptedItems: 4 })
    expect(content.staysEncrypted).toBe(true)
    expect(content.keyKept).toBe(true)
    expect(content.onlyJobOrRewriteDecrypts).toBe(true)
    expect(content.searchStillWorks).toBe(true)
  })

  it('offers three badge states and explains the change once it is not on', () => {
    expect(existingEncryptedContent({ state: 'on', encryptedItems: 0 }).badgeStates).toEqual([
      'encrypted',
      'wasEncrypted',
      'neverEncrypted',
    ])
    expect(existingEncryptedContent({ state: 'on', encryptedItems: 2 }).explanationShown).toBe(
      false,
    )
    expect(
      existingEncryptedContent({ state: 'windingDown', encryptedItems: 2 }).explanationShown,
    ).toBe(true)
  })
})

describe('workspaceDecryptJob', () => {
  it('runs in batches of fifty and resumes from the committed batch', () => {
    const job = workspaceDecryptJob({ items: 260, restartedAtBatch: 2 })
    expect(job.batchSize).toBe(50)
    expect(job.resumable).toBe(true)
    expect(job.checkpointIsABatchIndex).toBe(true)
    expect(job.itemsDone).toBe(100)
    expect(job.totalFixedAtStart).toBe(260)
  })

  it('audits per batch, never deletes history and leaves a valid state on cancel', () => {
    const job = workspaceDecryptJob({ items: 10, restartedAtBatch: 0 })
    expect(job.auditRowPerBatch).toBe(true)
    expect(job.auditRowPerItem).toBe(false)
    expect(job.deletesHistory).toBe(false)
    expect(job.cancelLeavesWindingDown).toBe(true)
    expect(job.skipsAFailedBatch).toBe(false)
  })
})

describe('vaultOffApproval', () => {
  const base = {
    admins: 2,
    requesterIsAnAdmin: true,
    countsChangedSinceRequest: false,
    legalHoldActive: false,
    hoursSinceRequest: 1,
  }

  it('allows the action with two admins and refuses a single admin', () => {
    expect(vaultOffApproval(base).allowed).toBe(true)
    expect(vaultOffApproval(base).refusal).toBeNull()
    const single = vaultOffApproval({ ...base, admins: 1 })
    expect(single.allowed).toBe(false)
    expect(single.refusal).toBe('singleAdmin')
  })

  it('refuses a legal hold, changed counts and an expired request', () => {
    expect(vaultOffApproval({ ...base, legalHoldActive: true }).refusal).toBe('legalHold')
    expect(vaultOffApproval({ ...base, countsChangedSinceRequest: true }).refusal).toBe(
      'countsChanged',
    )
    expect(vaultOffApproval({ ...base, hoursSinceRequest: 24 }).refusal).toBe('expired')
  })

  it('never lets the requester approve their own request and records both people', () => {
    const approval = vaultOffApproval({ ...base, requesterIsAnAdmin: false })
    expect(approval.allowed).toBe(false)
    expect(approval.requesterMayApproveOwnRequest).toBe(false)
    expect(approval.expiryHours).toBe(24)
    expect(approval.bothPeopleAuditedWithTimes).toBe(true)
  })
})

describe('turnOffStatements', () => {
  it('gates the button on reading all four statements, not a checkbox', () => {
    expect(turnOffStatements({ statementsRead: 3 }).buttonEnabled).toBe(false)
    expect(turnOffStatements({ statementsRead: 4 }).buttonEnabled).toBe(true)
    expect(turnOffStatements({ statementsRead: 4 }).gateIsScrollingNotACheckbox).toBe(true)
  })

  it('lists what stops, what stays, and the two sentences', () => {
    const screen = turnOffStatements({ statementsRead: 0 })
    expect(screen.statements.length).toBe(4)
    expect(screen.stopsListed).toBe(true)
    expect(screen.staysListed).toBe(true)
    expect(screen.readableByTheServiceSentence).toBe(true)
    expect(screen.appLockDistinction).toBe(true)
    expect(screen.availableInHelpAfterwards).toBe(true)
  })
})

describe('workspaceKeyRetention', () => {
  it('keeps a key while a backup or a version references it', () => {
    const kept = workspaceKeyRetention({ backupRefs: 2, versionRefs: 3 })
    expect(kept.keyKept).toBe(true)
    expect(kept.restoreStaysEncrypted).toBe(true)
    expect(kept.silentDecryptDuringRestore).toBe(false)
    expect(kept.historyMarksEncryptedVersions).toBe(true)
  })

  it('lists a key referenced only by backups and states the rule', () => {
    const onlyBackups = workspaceKeyRetention({ backupRefs: 1, versionRefs: 0 })
    expect(onlyBackups.listedInSettings).toBe(true)
    expect(onlyBackups.referencedOnlyByBackups).toBe(true)
    expect(onlyBackups.retentionRule).toBe('keptUntilNoBackupAndNoVersionReferencesIt')
    expect(workspaceKeyRetention({ backupRefs: 0, versionRefs: 0 }).keyKept).toBe(false)
  })
})

describe('vaultReEnable', () => {
  it('claims privacy only after the encrypt job completes', () => {
    expect(vaultReEnable({ encryptJobComplete: false }).claimsPrivate).toBe(false)
    expect(vaultReEnable({ encryptJobComplete: true }).claimsPrivate).toBe(true)
    expect(vaultReEnable({ encryptJobComplete: false }).stateUntilJobCompletes).toBe('windingUp')
  })

  it('keeps the past readability sentence and marks unencrypted history', () => {
    const enable = vaultReEnable({ encryptJobComplete: true })
    expect(enable.pastReadableSentence).toBe(true)
    expect(enable.historyMarksUnencryptedVersions).toBe(true)
    expect(enable.cancelLeavesWindingUp).toBe(true)
    expect(enable.needsTwoPeople).toBe(true)
  })
})

describe('workspaceDevicesAfterSwitch', () => {
  it('marks a device that has not checked in as a pending revocation', () => {
    expect(workspaceDevicesAfterSwitch({ deviceCheckedIn: true }).pendingRevocation).toBe(false)
    expect(workspaceDevicesAfterSwitch({ deviceCheckedIn: false }).pendingRevocation).toBe(true)
  })

  it('shows a device key id and never key material', () => {
    const device = workspaceDevicesAfterSwitch({ deviceCheckedIn: false })
    expect(device.showsKeyMaterial).toBe(false)
    expect(device.showsTheDeviceKeyId).toBe(true)
    expect(device.personCanRemoveADevice).toBe(true)
  })
})

describe('workspaceChangeAudit', () => {
  it('writes four rows for a completed change and two for a refusal', () => {
    expect(workspaceChangeAudit({ refused: false }).rows).toEqual([
      'requested',
      'approved',
      'jobStarted',
      'jobFinished',
    ])
    expect(workspaceChangeAudit({ refused: true }).rows).toEqual(['requested', 'refused'])
  })

  it('keeps counts only and stays append only', () => {
    const audit = workspaceChangeAudit({ refused: false })
    expect(audit.countsOnly).toBe(true)
    expect(audit.includesTitlesOrContent).toBe(false)
    expect(audit.survivesDeletion).toBe(true)
    expect(audit.appendOnly).toBe(true)
    expect(audit.correctionIsANewRow).toBe(true)
  })
})

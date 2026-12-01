import { describe, expect, it } from 'vitest'
import {
  ACCOUNT_DELETION_LIMITS,
  CLOSURE_ALERT_HOURS,
  DELETION_APPROVAL_DEFAULT_DAYS,
  accountDeletionFlow,
  accountDeletionLimits,
  deletionAfterKeyDestruction,
  deletionDuringAnIncident,
  deviceThatNeverConnects,
  exportBeforeClosing,
  ownedContent,
  recoveryRouteAfterDeletion,
  soleOwner,
  workspaceApproval,
} from '../src/private-vault'

describe('account deletion limits', () => {
  it('states the six things account deletion cannot promise', () => {
    expect(accountDeletionLimits()).toEqual(ACCOUNT_DELETION_LIMITS)
    expect(ACCOUNT_DELETION_LIMITS.length).toBe(6)
    expect(ACCOUNT_DELETION_LIMITS).toContain('cannotBeUndone')
  })

  it('returns the same list on every call', () => {
    expect(accountDeletionLimits()).toBe(ACCOUNT_DELETION_LIMITS)
  })
})

describe('accountDeletionFlow', () => {
  it('puts keys before closure and lists the workspaces first', () => {
    const flow = accountDeletionFlow({ legalHoldOnOwnedContent: false })
    expect(flow.steps).toEqual([
      'confirm',
      'listWhatWillBeLost',
      'transferOrDelete',
      'destroyKeys',
      'closeAccount',
    ])
    expect(flow.accountKeys).toEqual(['personalVaultKey', 'recoveryRoute', 'everyDeviceWrapping'])
    expect(flow.listsWorkspacesBeforeConfirming).toBe(true)
    expect(flow.irreversible).toBe(true)
    expect(flow.requiresATypedWord).toBe(true)
  })

  it('pauses on a legal hold and records itself in the audit export', () => {
    expect(accountDeletionFlow({ legalHoldOnOwnedContent: true }).pausedByALegalHold).toBe(true)
    expect(accountDeletionFlow({ legalHoldOnOwnedContent: false }).pausedByALegalHold).toBe(false)
    expect(accountDeletionFlow({ legalHoldOnOwnedContent: false }).noAccountKeySurvives).toBe(true)
  })
})

describe('ownedContent', () => {
  it('deletes personal items and transfers workspace items', () => {
    const personal = ownedContent({
      inAWorkspace: false,
      referencedByOthers: 0,
      ownerAgreedToDelete: false,
    })
    expect(personal.deletedWithTheAccount).toBe(true)
    expect(personal.survives).toBe(false)
    const workspace = ownedContent({
      inAWorkspace: true,
      referencedByOthers: 0,
      ownerAgreedToDelete: false,
    })
    expect(workspace.transferredToTheWorkspace).toBe(true)
    expect(workspace.survives).toBe(true)
    expect(workspace.changesTheOwnerField).toBe(true)
  })

  it('needs the owners agreement for referenced items and never changes a share', () => {
    const referenced = ownedContent({
      inAWorkspace: true,
      referencedByOthers: 3,
      ownerAgreedToDelete: false,
    })
    expect(referenced.needsTheWorkspaceOwnersAgreement).toBe(true)
    expect(referenced.changesAnyShare).toBe(false)
  })
})

describe('deviceThatNeverConnects', () => {
  it('keeps its cached content and cannot fetch more', () => {
    const silent = deviceThatNeverConnects({ deviceAcknowledged: false })
    expect(silent.keepsItsCachedContent).toBe(true)
    expect(silent.refreshTokensRevokedAtDeletion).toBe(true)
    expect(silent.canFetchNewContent).toBe(false)
    expect(silent.listedInTheDeletionRecord).toBe(true)
  })

  it('says so in the confirmation and lets the person queue a wipe first', () => {
    const silent = deviceThatNeverConnects({ deviceAcknowledged: false })
    expect(silent.confirmationSaysSo).toBe(true)
    expect(silent.canQueueAWipeBeforeDeleting).toBe(true)
    expect(deviceThatNeverConnects({ deviceAcknowledged: true }).keepsItsCachedContent).toBe(false)
  })
})

describe('recoveryRouteAfterDeletion', () => {
  it('destroys the recovery route and keeps a hashed suppression entry', () => {
    const route = recoveryRouteAfterDeletion()
    expect(route.destroyedWithTheAccountKeys).toBe(true)
    expect(route.recoveryAttemptFailsAtTheAddressCheck).toBe(true)
    expect(route.suppressionHoldsTheAddressHashAndTime).toBe(true)
    expect(route.newAccountStartsEmpty).toBe(true)
    expect(route.inheritsAnything).toBe(false)
  })
})

describe('soleOwner', () => {
  it('refuses while the person is the only owner and offers succession', () => {
    const refused = soleOwner({ workspacesWhereThePersonIsTheOnlyOwner: 2 })
    expect(refused.refused).toBe(true)
    expect(refused.namesTheWorkspaces).toBe(true)
    expect(refused.offersSuccession).toBe(true)
    expect(refused.deletesAWorkspaceImplicitly).toBe(false)
  })

  it('allows the deletion with no sole ownership', () => {
    expect(soleOwner({ workspacesWhereThePersonIsTheOnlyOwner: 0 }).refused).toBe(false)
  })
})

describe('workspaceApproval', () => {
  it('waits for approval and then proceeds after thirty days', () => {
    expect(DELETION_APPROVAL_DEFAULT_DAYS).toBe(30)
    const waiting = workspaceApproval({
      approvalRequired: true,
      approved: false,
      daysWaited: 5,
      refusals: 0,
    })
    expect(waiting.waits).toBe(true)
    expect(waiting.proceeds).toBe(false)
    const expired = workspaceApproval({
      approvalRequired: true,
      approved: false,
      daysWaited: 30,
      refusals: 0,
    })
    expect(expired.proceeds).toBe(true)
  })

  it('cannot be blocked forever and restarts the clock once on a refusal', () => {
    expect(
      workspaceApproval({ approvalRequired: true, approved: false, daysWaited: 40, refusals: 0 })
        .refusalCanBlockForever,
    ).toBe(false)
    expect(
      workspaceApproval({ approvalRequired: true, approved: false, daysWaited: 30, refusals: 1 })
        .restartsTheClockOnce,
    ).toBe(true)
    expect(
      workspaceApproval({ approvalRequired: true, approved: false, daysWaited: 30, refusals: 1 })
        .proceeds,
    ).toBe(false)
  })
})

describe('exportBeforeClosing', () => {
  it('generates the export before any key is destroyed', () => {
    const pending = exportBeforeClosing({ exportDeclined: false, exportComplete: false })
    expect(pending.offeredAtTheStart).toBe(true)
    expect(pending.keysDestroyed).toBe(false)
    expect(pending.encryptedWithAPassphraseTheProductDoesNotKeep).toBe(true)
  })

  it('records a declined export and has no passphrase reset', () => {
    const declined = exportBeforeClosing({ exportDeclined: true, exportComplete: false })
    expect(declined.decliningIsRecorded).toBe(true)
    expect(declined.keysDestroyed).toBe(true)
    expect(declined.passphraseReset).toBe(false)
    expect(exportBeforeClosing({ exportDeclined: false, exportComplete: true }).keysDestroyed).toBe(
      true,
    )
  })
})

describe('deletionDuringAnIncident', () => {
  it('allows the deletion and keeps the workspace investigation record', () => {
    const incident = deletionDuringAnIncident({ underInvestigation: true })
    expect(incident.deletionAllowed).toBe(true)
    expect(incident.investigationRecordSurvives).toBe(true)
    expect(incident.evidenceEncryptedToTheWorkspaceKey).toBe(true)
    expect(incident.personToldARecordExists).toBe(true)
    expect(incident.recordsLinkedByAccountId).toBe(true)
  })

  it('changes nothing when there is no investigation', () => {
    expect(
      deletionDuringAnIncident({ underInvestigation: false }).investigationRecordSurvives,
    ).toBe(false)
  })
})

describe('deletionAfterKeyDestruction', () => {
  it('closes without a key and leaves nothing readable', () => {
    const failed = deletionAfterKeyDestruction({ hoursFailing: 30 })
    expect(failed.state).toBe('closedPending')
    expect(failed.retryNeedsAKey).toBe(false)
    expect(failed.retryCompletesTheClosure).toBe(true)
    expect(failed.anyContentStillReadable).toBe(false)
  })

  it('raises an operator alert after twenty four hours', () => {
    expect(CLOSURE_ALERT_HOURS).toBe(24)
    expect(deletionAfterKeyDestruction({ hoursFailing: 30 }).operatorAlertAfterHours).toBe(24)
    expect(deletionAfterKeyDestruction({ hoursFailing: 2 }).operatorAlertAfterHours).toBe(0)
  })
})

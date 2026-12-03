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

import {
  ACCOUNT_DELETION_CONFLICT_RULE,
  ACCOUNT_DELETION_LIMITS,
  ACCOUNT_KEYS,
  APPROVAL_DEFAULT_DAYS,
  CONFIRM_WORD,
  DELETION_STEPS,
  accountKeySurvives,
  afterKeyDestructionFailure,
  approvalDeadline,
  approvalRequired,
  approvalState,
  auditExportBeforeClose,
  canLeaveThenDelete,
  closureAlert,
  declineExport,
  deletionPlan,
  deviceKeepsCacheUntilWipe,
  evidenceUnderWorkspaceKey,
  exportOfferedFirst,
  holdPausesDeletion,
  investigationNotice,
  investigationSurvives,
  keysMayBeDestroyed,
  linkedBy,
  newAccountStartsEmpty,
  onlyOwnerBlock,
  planContent,
  queuedWipe,
  recoveryAfterDeletion,
  retryNeedsKey,
  succession,
  suppressionEntry,
  suppressionRetentionDays,
  tokenRevokedAt,
  transferRecord,
  unansweredDevices,
  workspaceWithNoOtherMember,
} from '../src/private-vault/account-deletion'

const at = 1_700_000_000_000
const day = 86_400_000

describe('account deletion: the flow', () => {
  it('orders content, keys and closure and lists the workspaces', () => {
    const plan = deletionPlan([
      { workspaceId: 'ws-1', effect: 'items_transferred', itemCount: 4 },
      { workspaceId: 'ws-2', effect: 'sole_owner_blocked' as never, itemCount: 0 },
    ])
    expect(plan.steps).toEqual([...DELETION_STEPS])
    expect(plan.irreversible).toBe(true)
    expect(plan.confirmWord).toBe(CONFIRM_WORD)
    expect(plan.keysDestroyed).toEqual([...ACCOUNT_KEYS])
    expect(plan.workspaces).toHaveLength(2)
    expect(accountKeySurvives()).toBe(false)
    expect(auditExportBeforeClose()).toBe(true)
  })

  it('pauses on a hold and names it', () => {
    expect(holdPausesDeletion(null)).toEqual({ paused: false, line: null })
    const held = holdPausesDeletion('hold-7')
    expect(held.paused).toBe(true)
    expect(held.line?.params.hold).toBe('hold-7')
  })
})

describe('account deletion: owned content', () => {
  it('deletes personal items and transfers workspace items', () => {
    const outcome = planContent({
      personalItemIds: ['p1', 'p2'],
      workspaceItems: [
        { itemId: 'w1', workspaceId: 'ws-1', referencedBy: 0 },
        { itemId: 'w2', workspaceId: 'ws-2', referencedBy: 3 },
      ],
      deleteRequestedWorkspaceIds: [],
      workspaceOwnerAgrees: false,
    })
    expect(outcome.deletedPersonal).toEqual(['p1', 'p2'])
    expect(outcome.transferred).toEqual(['w1', 'w2'])
    expect(outcome.deleteRequested).toEqual([])
  })

  it('needs the owner agreement to delete a referenced workspace item', () => {
    const refused = planContent({
      personalItemIds: [],
      workspaceItems: [{ itemId: 'w2', workspaceId: 'ws-2', referencedBy: 3 }],
      deleteRequestedWorkspaceIds: ['ws-2'],
      workspaceOwnerAgrees: false,
    })
    expect(refused.deleteRequested).toEqual([])
    expect(refused.refusedDeletion).toEqual([{ itemId: 'w2', reason: 'owner_agreement' }])
    const agreed = planContent({
      personalItemIds: [],
      workspaceItems: [{ itemId: 'w2', workspaceId: 'ws-2', referencedBy: 3 }],
      deleteRequestedWorkspaceIds: ['ws-2'],
      workspaceOwnerAgrees: true,
    })
    expect(agreed.deleteRequested).toEqual(['w2'])
    expect(transferRecord('w1', 'ana', 'ws-1', at).sharesChanged).toBe(false)
  })
})

describe('account deletion: devices', () => {
  it('revokes tokens at deletion and keeps the cache until a wipe', () => {
    expect(tokenRevokedAt()).toBe('deletion')
    expect(deviceKeepsCacheUntilWipe()).toBe(true)
    expect(queuedWipe('dev-1')).toEqual({ queued: true, deviceId: 'dev-1' })
    expect(
      unansweredDevices([
        { deviceId: 'mine', ownedByPerson: true, acknowledged: false },
        { deviceId: 'theirs', ownedByPerson: false, acknowledged: false },
        { deviceId: 'done', ownedByPerson: true, acknowledged: true },
      ]),
    ).toEqual(['mine'])
  })
})

describe('account deletion: the recovery route', () => {
  it('dies with the account and suppresses the address as a hash', () => {
    expect(recoveryAfterDeletion()).toEqual({
      ok: false,
      reason: 'no_account',
      createsAccount: false,
    })
    const entry = suppressionEntry('hash-1', at)
    expect(entry).toEqual({ addressHash: 'hash-1', at, name: null })
    expect(newAccountStartsEmpty()).toBe(true)
    expect(suppressionRetentionDays(365)).toBe(365)
  })
})

describe('account deletion: a workspace the person owns alone', () => {
  it('blocks the deletion and names every such workspace', () => {
    const blocked = onlyOwnerBlock([
      { workspaceId: 'ws-1', ownerIds: ['ana'], personId: 'ana', memberCount: 3 },
      { workspaceId: 'ws-2', ownerIds: ['ana', 'bo'], personId: 'ana', memberCount: 2 },
    ])
    expect(blocked.blocked).toBe(true)
    expect(blocked.workspaces).toEqual(['ws-1'])
    expect(
      onlyOwnerBlock([{ workspaceId: 'ws-2', ownerIds: ['bo'], personId: 'ana', memberCount: 2 }])
        .blocked,
    ).toBe(false)
    expect(succession('ws-1', 'bo').requiresAcceptance).toBe(true)
    expect(workspaceWithNoOtherMember()).toEqual({ mustDeleteWorkspaceFirst: true })
  })
})

describe('account deletion: approval', () => {
  it('waits for the owner and a second admin, and proceeds after thirty days', () => {
    expect(APPROVAL_DEFAULT_DAYS).toBe(30)
    expect(approvalRequired(3, 3)).toBe(true)
    expect(approvalRequired(2, 3)).toBe(false)
    expect(approvalState(['owner'], ['owner', 'admin'])).toEqual({
      done: false,
      waitingFor: ['admin'],
    })
    expect(approvalState(['owner', 'admin'], ['owner', 'admin']).done).toBe(true)
    expect(approvalDeadline(at, 0)).toBe(at + APPROVAL_DEFAULT_DAYS * day)
    expect(approvalDeadline(at, 1)).toBe(at + 2 * APPROVAL_DEFAULT_DAYS * day)
    expect(canLeaveThenDelete()).toBe(true)
  })
})

describe('account deletion: the export', () => {
  it('is offered first and no key goes until it finishes or is declined', () => {
    expect(exportOfferedFirst()).toBe(true)
    expect(keysMayBeDestroyed('pending')).toBe(false)
    expect(keysMayBeDestroyed('completed')).toBe(true)
    expect(keysMayBeDestroyed('declined')).toBe(true)
    expect(declineExport().recorded).toBe(true)
  })
})

describe('account deletion: an incident', () => {
  it('keeps the investigation records under the workspace', () => {
    expect(investigationSurvives()).toBe(true)
    expect(evidenceUnderWorkspaceKey()).toBe(true)
    expect(linkedBy()).toBe('accountId')
    expect(investigationNotice().contents).toBeNull()
  })
})

describe('account deletion: a failure after the keys', () => {
  it('leaves a closed pending account and a retry that needs no key', () => {
    const state = afterKeyDestructionFailure()
    expect(state).toEqual({ state: 'closed_pending', readableContent: false })
    expect(retryNeedsKey()).toBe(false)
    expect(closureAlert(23)).toEqual({ alert: null })
    expect(closureAlert(24)).toEqual({ alert: 'operators' })
  })
})

describe('account deletion: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(ACCOUNT_DELETION_LIMITS).toHaveLength(7)
    expect(new Set(ACCOUNT_DELETION_LIMITS).size).toBe(7)
    expect(ACCOUNT_DELETION_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})

/** An item two people must open (ENC-960 to ENC-969). */
import { describe, expect, it } from 'vitest'
import {
  ARCHIVED_REPLACEMENT_LINE,
  CREATION_REQUIREMENT_LINE,
  DUAL_CODE_DIGITS,
  DUAL_CODE_TRIES,
  DUAL_CONTROL_LIMITS,
  DUAL_CONTROL_PARTS,
  DUAL_CONTROL_THRESHOLD,
  DUAL_SESSION_MS,
  HOLDER_UNAVAILABLE_LINE,
  NEEDS_TWO_HOLDERS_LINE,
  UNAVAILABLE_ALTERNATIVE,
  archivedDeleteAllowed,
  archivedOpenAllowed,
  archivedReplacementAllowed,
  confirmDelete,
  copyDecision,
  dualControlLimits,
  endDualSession,
  exportOffered,
  folderReaderCanOpen,
  folderReaderSeesHolders,
  holderCanReleaseWithoutFolder,
  holderNeedsFolderAccess,
  lateJoinAllowed,
  moveChangesHolders,
  onHolderRemoved,
  onePartOpens,
  openDualSession,
  overrideAction,
  partsMeetOnDevice,
  partsMeetOnServer,
  planSplit,
  queuePartForLater,
  readAllowed,
  refusalShownOncePerOpen,
  remainingPartUsableAlone,
  replaceHolder,
  restoreNeedsBothHolders,
  revealEndsWithSession,
  splitLocation,
  submitDualCode,
  trashDays,
} from '../src/private-vault/dual-control'

const T0 = 1_700_000_000_000
const wrap = (holderId: string) => `wrapped-for-${holderId}`
const split = () => planSplit({ holderIds: ['alice', 'bob'], wrap })

describe('the split (ENC-960)', () => {
  it('splits two of two, one part per holder', () => {
    const plan = split()
    expect(plan.threshold).toBe(DUAL_CONTROL_THRESHOLD)
    expect(plan.parts).toHaveLength(DUAL_CONTROL_PARTS)
    expect(plan.parts.map((p) => p.holderId)).toEqual(['alice', 'bob'])
    expect(plan.parts[0].wrapped).toBe('wrapped-for-alice')
    expect(splitLocation()).toBe('one_device')
    expect(NEEDS_TWO_HOLDERS_LINE).toBe('vault.dual_control.needs_two_holders')
  })

  it('refuses one holder alone and the same person twice', () => {
    expect(() => planSplit({ holderIds: ['alice'], wrap })).toThrow(/need_two_holders/)
    expect(() => planSplit({ holderIds: ['alice', 'alice'], wrap })).toThrow(/same_holder_twice/)
  })

  it('opens only with both parts', () => {
    expect(onePartOpens(1)).toBe(false)
    expect(onePartOpens(2)).toBe(true)
  })
})

describe('the session (ENC-961, ENC-966)', () => {
  const code = () => '123456'

  it('opens a five minute session with a six digit code', () => {
    const s = openDualSession({ openedBy: 'alice', now: T0, code })
    expect(s.status).toBe('open')
    expect(s.code).toHaveLength(DUAL_CODE_DIGITS)
    expect(s.expiresAt - s.openedAt).toBe(DUAL_SESSION_MS)
    expect(DUAL_CODE_TRIES).toBe(3)
  })

  it('unlocks when the second holder enters the code, on one device and never on the server', () => {
    const s = openDualSession({ openedBy: 'alice', now: T0, code })
    const result = submitDualCode(s, { code: '123456', holderId: 'bob', now: T0 + 1_000 })
    expect(result.ok).toBe(true)
    expect(result.session.status).toBe('unlocked')
    expect(partsMeetOnServer()).toBe(false)
    expect(partsMeetOnDevice()).toBe('device')
  })

  it('ends the session after three failed codes', () => {
    let s = openDualSession({ openedBy: 'alice', now: T0, code })
    for (let i = 0; i < DUAL_CODE_TRIES; i++) {
      const step = submitDualCode(s, { code: '000000', holderId: 'bob', now: T0 + i })
      expect(step.ok).toBe(false)
      s = step.session
    }
    expect(s.status).toBe('ended')
    expect(s.failedCodes).toBe(DUAL_CODE_TRIES)
    expect(submitDualCode(s, { code: '123456', holderId: 'bob', now: T0 + 10 }).reason).toBe(
      'session_ended',
    )
  })

  it('refuses the opener entering their own code and ends on expiry', () => {
    const s = openDualSession({ openedBy: 'alice', now: T0, code })
    expect(submitDualCode(s, { code: '123456', holderId: 'alice', now: T0 + 1 }).ok).toBe(false)
    const late = submitDualCode(s, { code: '123456', holderId: 'bob', now: T0 + DUAL_SESSION_MS })
    expect(late.reason).toBe('session_ended')
  })

  it('lets either holder end it and lets a slow holder join inside the window', () => {
    const s = openDualSession({ openedBy: 'alice', now: T0, code })
    expect(lateJoinAllowed(s, T0 + DUAL_SESSION_MS - 1)).toBe(true)
    expect(lateJoinAllowed(s, T0 + DUAL_SESSION_MS)).toBe(false)
    expect(endDualSession(s).status).toBe('ended')
    expect(endDualSession({ ...s, status: 'ended' }).status).toBe('ended')
  })
})

describe('an unavailable holder (ENC-962, ENC-963)', () => {
  it('offers no override and names the recovery path instead', () => {
    expect(overrideAction()).toBeNull()
    expect(UNAVAILABLE_ALTERNATIVE).toBe('workspace_recovery_path')
    expect(HOLDER_UNAVAILABLE_LINE).toBe('vault.dual_control.holder_unavailable')
  })

  it('replaces a holder only when both remaining parties confirm, and resplits', () => {
    const request = {
      ownerId: 'owner',
      remainingHolderId: 'bob',
      newHolderId: 'carol',
      requestedBy: 'bob',
    }
    const refused = replaceHolder({ ...request, confirmedBy: ['bob'] }, { now: T0, wrap })
    expect(refused.ok).toBe(false)
    expect(refused.reason).toBe('needs_both_parties')
    const done = replaceHolder({ ...request, confirmedBy: ['bob', 'owner'] }, { now: T0, wrap })
    expect(done.ok).toBe(true)
    expect(done.resplit).toBe(true)
    expect(done.parts.map((p) => p.holderId)).toEqual(['bob', 'carol'])
    expect(done.record).toEqual({ at: T0, names: ['bob', 'carol'] })
    expect(
      replaceHolder(
        { ...request, requestedBy: 'mallory', confirmedBy: ['bob', 'owner'] },
        { now: T0, wrap },
      ).reason,
    ).toBe('not_a_party')
  })

  it('leaves the item unopenable when a holder leaves, and tells the other one', () => {
    const result = onHolderRemoved(split().parts, 'bob')
    expect(result.parts.map((p) => p.holderId)).toEqual(['alice'])
    expect(result.openable).toBe(false)
    expect(result.line).toBe('vault.dual_control.holder_removed')
    expect(result.notifyHolderId).toBe('alice')
    expect(remainingPartUsableAlone()).toBe(false)
  })
})

describe('copying, reading, folders and archives (ENC-964, ENC-965, ENC-968)', () => {
  it('refuses a copy, allows reading, and offers no export', () => {
    expect(copyDecision()).toEqual({ allowed: false, reason: 'two_person_open' })
    expect(readAllowed()).toBe(true)
    expect(exportOffered()).toBe(false)
    expect(revealEndsWithSession()).toBe(true)
    expect(refusalShownOncePerOpen()).toBe(true)
  })

  it('shows holders to a folder reader who still cannot open, and needs no folder access from a holder', () => {
    expect(folderReaderSeesHolders()).toBe(true)
    expect(folderReaderCanOpen()).toBe(false)
    expect(holderNeedsFolderAccess()).toBe(false)
    expect(holderCanReleaseWithoutFolder()).toBe(true)
    expect(moveChangesHolders()).toBe(false)
  })

  it('opens while archived but refuses a replacement or a delete', () => {
    expect(archivedOpenAllowed()).toBe(true)
    expect(archivedReplacementAllowed()).toBe(false)
    expect(archivedDeleteAllowed()).toBe(false)
    expect(ARCHIVED_REPLACEMENT_LINE).toBe('vault.dual_control.replacement_waits_for_unarchive')
  })
})

describe('creation and deleting (ENC-966, ENC-967)', () => {
  it('states that both holders must be online and never queues a part', () => {
    expect(CREATION_REQUIREMENT_LINE).toBe('vault.dual_control.both_holders_online')
    expect(queuePartForLater()).toBe(false)
  })

  it('deletes only with the manage grant and both holders confirming', () => {
    const holders = ['alice', 'bob']
    const confirmations = [
      { holderId: 'alice', at: T0 },
      { holderId: 'bob', at: T0 + 5 },
    ]
    expect(
      confirmDelete({ hasManage: false, holders, confirmations, ownerId: 'owner' }).reason,
    ).toBe('no_manage')
    expect(
      confirmDelete({
        hasManage: true,
        holders,
        confirmations: [confirmations[0]],
        ownerId: 'owner',
      }).reason,
    ).toBe('needs_both_holders')
    const done = confirmDelete({ hasManage: true, holders, confirmations, ownerId: 'owner' })
    expect(done.ok).toBe(true)
    expect(done.tombstones).toBe(true)
    expect(done.confirmations.map((c) => c.holderId)).toEqual(['alice', 'bob'])
    expect(
      confirmDelete({ hasManage: true, holders, confirmations, ownerId: 'owner', refusedBy: 'bob' })
        .reason,
    ).toBe('holder_refused')
  })

  it('counts the owner only when they are a holder', () => {
    const holders = ['owner', 'bob']
    expect(
      confirmDelete({
        hasManage: true,
        holders,
        confirmations: [{ holderId: 'bob', at: T0 }],
        ownerId: 'owner',
      }).reason,
    ).toBe('needs_both_holders')
  })

  it('keeps the trash thirty days and needs both holders to restore', () => {
    expect(trashDays()).toBe(30)
    expect(restoreNeedsBothHolders()).toBe(true)
  })

  it('states the seven limits', () => {
    expect(dualControlLimits()).toHaveLength(7)
    expect(DUAL_CONTROL_LIMITS).toContain('cannot_queue_a_part_for_an_offline_holder')
    expect(DUAL_CONTROL_LIMITS).toContain('a_security_rule_beats_a_convenient_open')
  })
})

/** The workspace key and its ceremony (ENC-290 to ENC-299). */
import { describe, expect, it } from 'vitest'
import {
  AUDIT_FIELDS,
  CEREMONY_TTL_MS,
  CUSTODIAN_WARNING_DAYS,
  OWNERS_OFFLINE_LINE,
  OWNER_NOTICE_DAYS,
  RECOVERY_DELAY_MS,
  RECOVERY_SHARES_NEEDED,
  RECOVERY_SHARE_TOTAL,
  REENCRYPT_MS_PER_1000_ITEMS,
  WORKSPACE_KEY_LIMITS,
  activateWithRecoveryKey,
  activateWithSecondCustodian,
  activationQueued,
  addCustodian,
  auditRow,
  auditVisibleTo,
  cancelRecovery,
  ceremonyRunsOnDevice,
  completeRecovery,
  confirmCustodian,
  contentKeyFor,
  createWorkspaceKey,
  custodianAvailability,
  custodianWriteState,
  emptyRecovery,
  expiredCeremonyLeavesNoKey,
  isCustodianRole,
  lockoutRoute,
  oneCustodianCanWrite,
  reEncryptEstimateMs,
  removedCustodianSeesOwnRows,
  removeCustodian,
  replaceWrap,
  retiredEpochReadable,
  serverAcceptsKeyField,
  serverCanVerifyWrapContents,
  serverValidates,
  shareLivesOnService,
  startRecovery,
  supportCanRunStep,
  wrapAssociatedData,
  wrapValidFor,
  workspaceKeyLimits,
} from '../src/private-vault/workspace-key'

const T0 = 1_700_000_000_000
const DAY = 86_400_000

const fresh = () =>
  createWorkspaceKey({
    workspaceId: 'ws-1',
    custodianId: 'alice',
    deviceId: 'alice-phone',
    bytes: 'wrapped-alice',
    now: T0,
  })

const active = () => {
  const created = fresh()
  return activateWithSecondCustodian(created, {
    custodianId: 'bob',
    deviceId: 'bob-phone',
    bytes: 'wrapped-bob',
    now: T0 + 1_000,
  }).state
}

describe('establishing the key (ENC-290, ENC-291)', () => {
  it('starts inactive with one wrap and a 72 hour ceremony', () => {
    const s = fresh()
    expect(s.status).toBe('inactive')
    expect(s.wraps).toHaveLength(1)
    expect(s.ceremonyExpiresAt - s.createdAt).toBe(CEREMONY_TTL_MS)
    expect(contentKeyFor(s)).toEqual({ key: 'local_only' })
    expect(isCustodianRole('owner')).toBe(true)
    expect(isCustodianRole('member')).toBe(false)
  })

  it('activates only with a second custodian wrap, and holds no content under an inactive key', () => {
    const s = fresh()
    const result = activateWithSecondCustodian(s, {
      custodianId: 'bob',
      deviceId: 'bob-phone',
      bytes: 'wrapped-bob',
      now: T0 + 1_000,
    })
    expect(result.ok).toBe(true)
    expect(result.state.status).toBe('active')
    expect(result.state.wraps).toHaveLength(2)
    expect(contentKeyFor(result.state)).toEqual({ key: 'active_epoch' })
  })

  it('expires the ceremony, and an unfinished ceremony leaves no active key', () => {
    const s = fresh()
    const late = activateWithSecondCustodian(s, {
      custodianId: 'bob',
      deviceId: 'bob-phone',
      bytes: 'wrapped-bob',
      now: T0 + CEREMONY_TTL_MS,
    })
    expect(late.reason).toBe('ceremony_expired')
    expect(expiredCeremonyLeavesNoKey(s, T0 + CEREMONY_TTL_MS)).toBe(true)
    expect(activateWithRecoveryKey(s, T0 + CEREMONY_TTL_MS).ok).toBe(false)
  })

  it('activates a single owner with a recovery key and records the weaker position', () => {
    const result = activateWithRecoveryKey(fresh(), T0 + 5)
    expect(result.ok).toBe(true)
    expect(result.state.status).toBe('active')
    expect(result.state.activatedWithRecoveryKey).toBe(true)
  })
})

describe('how a wrap is made (ENC-292)', () => {
  it('binds the custodian and the key id and fails on another device', () => {
    expect(wrapAssociatedData({ custodianId: 'alice', keyId: 'k1' })).toBe('k1:alice')
    const s = fresh()
    expect(wrapValidFor(s.wraps[0], 'alice-phone')).toBe(true)
    expect(wrapValidFor(s.wraps[0], 'alice-laptop')).toBe(false)
    expect(serverCanVerifyWrapContents()).toBe(false)
  })

  it('replaces a wrap rather than editing it, and blocks writes when it will not open', () => {
    const s = fresh()
    const replaced = replaceWrap(s, {
      custodianId: 'alice',
      deviceId: 'alice-laptop',
      bytes: 'wrapped-2',
    })
    expect(replaced.wraps[0]).toMatchObject({ deviceId: 'alice-laptop', bytes: 'wrapped-2' })
    expect(replaced.wraps).toHaveLength(1)
    expect(custodianWriteState(false)).toEqual({ blocked: true, error: 'wrap_unreadable' })
    expect(custodianWriteState(true)).toEqual({ blocked: false, error: null })
  })
})

describe('adding and removing custodians (ENC-293, ENC-294)', () => {
  const add = (over: Partial<Parameters<typeof addCustodian>[1]> = {}) =>
    addCustodian(active(), {
      actorId: 'alice',
      actorHasAdminKeys: true,
      stepUp: true,
      custodianId: 'carol',
      deviceId: 'carol-phone',
      bytes: 'wrapped-carol',
      at: T0 + 2_000,
      ...over,
    })

  it('needs the admin keys permission and a step-up proof, and re-encrypts nothing', () => {
    expect(add({ actorHasAdminKeys: false }).reason).toBe('needs_admin_keys')
    expect(add({ stepUp: false }).reason).toBe('needs_step_up')
    const done = add()
    expect(done.ok).toBe(true)
    expect(done.contentReEncrypted).toBe(false)
    expect(done.state.wraps).toHaveLength(3)
    expect(done.state.wraps[2].pending).toBe(true)
    expect(done.audit).toMatchObject({ step: 'custodian_added', outcome: 'ok' })
  })

  it('makes a new custodian active only after they open the wrap', () => {
    const done = add()
    const confirmed = confirmCustodian(done.state, 'carol')
    expect(confirmed.wraps.find((w) => w.custodianId === 'carol')?.pending).toBe(false)
  })

  it('rotates the epoch on removal and keeps the old content readable', () => {
    const s = active()
    const result = removeCustodian(s, {
      actorId: 'alice',
      custodianId: 'bob',
      at: T0 + DAY,
      itemCount: 2_000,
    })
    expect(result.ok).toBe(true)
    expect(result.rotated).toBe(true)
    expect(result.state.epoch).toBe(s.epoch + 1)
    expect(result.state.retiredEpochs).toContain(s.epoch)
    expect(result.state.wraps.map((w) => w.custodianId)).toEqual(['alice'])
    expect(result.state.wraps[0].epoch).toBe(result.state.epoch)
    expect(result.reEncryptJob?.estimatedMs).toBe(REENCRYPT_MS_PER_1000_ITEMS * 2)
    expect(reEncryptEstimateMs(0)).toBe(0)
    expect(retiredEpochReadable()).toBe(true)
  })

  it('refuses removing the last custodian', () => {
    const one = fresh()
    expect(removeCustodian(one, { actorId: 'alice', custodianId: 'alice', at: T0 }).reason).toBe(
      'last_custodian',
    )
  })
})

describe('availability (ENC-295)', () => {
  it('warns when fewer than two custodians opened the key, and tells owners weekly while one is left', () => {
    expect(CUSTODIAN_WARNING_DAYS).toBe(30)
    expect(OWNER_NOTICE_DAYS).toBe(7)
    const warned = custodianAvailability({
      activeCustodians: ['alice', 'bob'],
      openedWithinDays: ['alice'],
    })
    expect(warned.warning).toEqual({ show: true, missing: ['bob'] })
    expect(warned.ownerNotice).toBeNull()
    const one = custodianAvailability({ activeCustodians: ['alice'], openedWithinDays: ['alice'] })
    expect(one.ownerNotice).toEqual({ weekly: true, until: 'a_second_custodian_is_added' })
    expect(one.warning).toBeNull()
    expect(one.lockout).toBe(false)
    expect(custodianAvailability({ activeCustodians: [], openedWithinDays: [] }).lockout).toBe(true)
  })

  it('lets one custodian write and names the lockout route', () => {
    expect(oneCustodianCanWrite(1)).toBe(true)
    expect(oneCustodianCanWrite(0)).toBe(false)
    expect(lockoutRoute(true)).toBe('workspace_recovery_key')
    expect(lockoutRoute(false)).toBe('none')
  })
})

describe('recovery (ENC-296)', () => {
  it('is off by default and needs two shares with a step-up from each holder', () => {
    const s = active()
    expect(RECOVERY_SHARE_TOTAL).toBe(3)
    expect(RECOVERY_SHARES_NEEDED).toBe(2)
    expect(startRecovery(s, { shares: 2, stepUpFromEachHolder: true, now: T0 }).reason).toBe(
      'not_escrowed',
    )
    const escrowed = { ...s, escrowEnabled: true }
    expect(startRecovery(escrowed, { shares: 1, stepUpFromEachHolder: true, now: T0 }).reason).toBe(
      'needs_two_shares',
    )
    expect(
      startRecovery(escrowed, { shares: 2, stepUpFromEachHolder: false, now: T0 }).reason,
    ).toBe('needs_step_up')
    const started = startRecovery(escrowed, { shares: 2, stepUpFromEachHolder: true, now: T0 })
    expect(started.ok).toBe(true)
    expect(started.recovery.completesAt).toBe(T0 + RECOVERY_DELAY_MS)
    expect(shareLivesOnService()).toBe(false)
  })

  it('cancels during the delay and writes a new epoch only when complete', () => {
    const s = { ...active(), escrowEnabled: true }
    const started = startRecovery(s, { shares: 2, stepUpFromEachHolder: true, now: T0 }).recovery
    expect(cancelRecovery(started).status).toBe('cancelled')
    const early = completeRecovery(s, started, T0 + 1)
    expect(early.ok).toBe(false)
    expect(early.state.epoch).toBe(s.epoch)
    const done = completeRecovery(s, started, T0 + RECOVERY_DELAY_MS)
    expect(done.ok).toBe(true)
    expect(done.recovery.newEpoch).toBe(s.epoch + 1)
    expect(done.state.retiredEpochs).toContain(s.epoch)
    expect(emptyRecovery().status).toBe('none')
  })
})

describe('the audit and the service (ENC-297, ENC-298)', () => {
  it('records who, when and which epoch, and never key or wrap bytes', () => {
    expect([...AUDIT_FIELDS]).toEqual(['workspaceId', 'actorId', 'epoch', 'step', 'outcome'])
    const row = auditRow({
      workspaceId: 'ws-1',
      actorId: 'alice',
      epoch: 2,
      step: 'rotated',
      outcome: 'ok',
    })
    expect(Object.keys(row).sort()).toEqual([...AUDIT_FIELDS].sort())
    expect(JSON.stringify(row)).not.toContain('wrapped-')
    expect(auditVisibleTo({ isOwner: false, hasKeyPermission: true })).toBe(true)
    expect(auditVisibleTo({ isOwner: false, hasKeyPermission: false })).toBe(false)
    const rows = [
      {
        workspaceId: 'ws-1',
        actorId: 'alice',
        epoch: 1,
        step: 'custodian_removed' as const,
        outcome: 'ok' as const,
      },
      {
        workspaceId: 'ws-1',
        actorId: 'bob',
        epoch: 1,
        step: 'custodian_added' as const,
        outcome: 'ok' as const,
      },
    ]
    expect(removedCustodianSeesOwnRows(rows, 'alice')).toHaveLength(1)
    const removalByOther = { ...rows[1], step: 'custodian_removed' as const }
    expect(removedCustodianSeesOwnRows([removalByOther], 'carol')).toHaveLength(1)
  })

  it('keeps every step on a device and refuses a key field on a route', () => {
    expect(ceremonyRunsOnDevice()).toBe(true)
    expect(serverAcceptsKeyField('key')).toBe(false)
    expect(serverAcceptsKeyField('share')).toBe(false)
    expect(serverAcceptsKeyField('workspaceId')).toBe(true)
    expect(serverValidates('shape')).toBe(true)
    expect(serverValidates('permission')).toBe(true)
    expect(serverValidates('wrap_correctness')).toBe(false)
    expect(supportCanRunStep()).toBe(false)
    expect(activationQueued()).toBe(false)
    expect(OWNERS_OFFLINE_LINE).toBe('vault.workspace_key.needs_an_owner_device')
  })
})

describe('the stated limits (ENC-299)', () => {
  it('lists five limits', () => {
    expect(workspaceKeyLimits()).toHaveLength(5)
    expect(WORKSPACE_KEY_LIMITS).toContain('cannot_stop_a_custodian_sharing_the_key_by_hand')
    expect(WORKSPACE_KEY_LIMITS).toContain('a_custodian_reads_all_workspace_content')
  })
})

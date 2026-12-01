import { describe, expect, it } from 'vitest'
import {
  EMERGENCY_GRANT_DAYS,
  EMERGENCY_INVITE_DAYS,
  EMERGENCY_NEVER_STORED,
  EMERGENCY_STEPS,
  EMERGENCY_STORED,
  acceptInvite,
  approveEarly,
  canInviteNominee,
  cancelRequest,
  createInvite,
  endGrant,
  grantState,
  holdsKeyMaterial,
  emergencyInviteState,
  lockoutEndsAt,
  mayNameNominee,
  mayReadRecord,
  mayStoreWrap,
  methodAllowed,
  noticeKey,
  noticeRecipients,
  normalizeWaitingDays,
  openGrant,
  recordEmergencyEvent,
  recordVerificationFailure,
  emergencyRemainingLabel,
  remainingMs,
  repeatRequestNote,
  requestState,
  routeAccess,
  startRequest,
  type EmergencyRequest,
  type VerificationFacts,
} from '../src/private-vault'

const DAY = 86_400_000
const T0 = Date.UTC(2026, 0, 10, 12, 0, 0)

const goodVerification: VerificationFacts = {
  lastAuthAt: T0 - 60_000,
  secondFactorEnrolled: false,
  secondFactorPassed: false,
  recentFailures: [],
}

function begin(over: Partial<Parameters<typeof startRequest>[0]> = {}) {
  return startRequest({
    id: 'r1',
    accessId: 'a1',
    ownerId: 'owner',
    nomineeId: 'nom',
    actorId: 'nom',
    waitingDays: 3,
    verification: goodVerification,
    hasLiveRequestOrGrant: false,
    now: T0,
    ...over,
  })
}

function waiting(): EmergencyRequest {
  const v = begin()
  if (!v.ok) throw new Error('setup')
  return v.value.request
}

describe('waiting period range (ENC-152)', () => {
  it('defaults to 7 and clamps into 3 to 30 whole days', () => {
    expect(normalizeWaitingDays(undefined)).toBe(7)
    expect(normalizeWaitingDays(Number.NaN)).toBe(7)
    expect(normalizeWaitingDays(0)).toBe(3)
    expect(normalizeWaitingDays(2.4)).toBe(3)
    expect(normalizeWaitingDays(90)).toBe(30)
    expect(normalizeWaitingDays(14)).toBe(14)
  })
})

describe('setting up a nominee (ENC-150, ENC-151)', () => {
  const base = {
    ownerId: 'owner',
    nomineeId: 'nom',
    ownerUnlocked: true,
    nomineeHasPublishedKey: true,
    hasActiveNominee: false,
  }
  it('needs the owner unlocked, a published key and no other nominee', () => {
    expect(canInviteNominee(base).ok).toBe(true)
    expect(canInviteNominee({ ...base, ownerUnlocked: false })).toEqual({
      ok: false,
      denial: 'owner_locked',
    })
    expect(canInviteNominee({ ...base, nomineeHasPublishedKey: false })).toEqual({
      ok: false,
      denial: 'nominee_has_no_key',
    })
    expect(canInviteNominee({ ...base, hasActiveNominee: true })).toEqual({
      ok: false,
      denial: 'nominee_already_set',
    })
    expect(canInviteNominee({ ...base, nomineeId: 'owner' })).toEqual({
      ok: false,
      denial: 'self_nominee',
    })
  })
  it('lets the owner replace the one nominee', () => {
    expect(canInviteNominee({ ...base, hasActiveNominee: true, replacing: true }).ok).toBe(true)
  })
  it('expires an unaccepted invite in 14 days and stores no wrap until accepted', () => {
    const inv = createInvite('owner', 'nom', T0)
    expect(inv.expiresAt - T0).toBe(EMERGENCY_INVITE_DAYS * DAY)
    expect(emergencyInviteState(inv, T0 + 13 * DAY)).toBe('pending')
    expect(emergencyInviteState(inv, T0 + 14 * DAY)).toBe('expired')
    expect(mayStoreWrap(inv, T0)).toEqual({ ok: false, denial: 'invite_not_accepted' })
    const accepted = acceptInvite(inv, 'nom', T0 + DAY)
    expect(accepted.ok).toBe(true)
    if (accepted.ok) expect(mayStoreWrap(accepted.value, T0 + DAY).ok).toBe(true)
  })
  it('lets only the named nominee accept, and not after expiry', () => {
    const inv = createInvite('owner', 'nom', T0)
    expect(acceptInvite(inv, 'owner', T0)).toEqual({ ok: false, denial: 'not_nominee' })
    expect(acceptInvite(inv, 'nom', T0 + 15 * DAY)).toEqual({ ok: false, denial: 'invite_expired' })
    expect(mayStoreWrap(inv, T0 + 15 * DAY)).toEqual({ ok: false, denial: 'invite_expired' })
  })
})

describe('starting a request (ENC-152, ENC-157)', () => {
  it('starts the clock at confirmation and returns an absolute unlock time', () => {
    const v = begin({ waitingDays: 3 })
    expect(v.ok).toBe(true)
    if (!v.ok) return
    expect(v.value.request.unlocksAt).toBe(T0 + 3 * DAY)
    expect(v.value.notifyOwner.startAt).toBe(T0)
    expect(v.value.notifyOwner.reminderAt).toBe(T0 + 2 * DAY)
  })
  it('uses the default 7 days when none is set', () => {
    const v = begin({ waitingDays: undefined })
    expect(v.ok && v.value.request.unlocksAt).toBe(T0 + 7 * DAY)
  })
  it('only the nominee can ask, never anyone else', () => {
    expect(begin({ actorId: 'owner' })).toEqual({ ok: false, denial: 'not_nominee' })
    expect(begin({ actorId: 'support' })).toEqual({ ok: false, denial: 'not_nominee' })
  })
  it('needs a sign-in in the last 10 minutes', () => {
    const stale = { ...goodVerification, lastAuthAt: T0 - 11 * 60_000 }
    expect(begin({ verification: stale })).toEqual({ ok: false, denial: 'not_fresh' })
    expect(begin({ verification: { ...goodVerification, lastAuthAt: null } }).ok).toBe(false)
    const edge = { ...goodVerification, lastAuthAt: T0 - 10 * 60_000 }
    expect(begin({ verification: edge }).ok).toBe(true)
  })
  it('needs the second factor when one is enrolled', () => {
    const v = { ...goodVerification, secondFactorEnrolled: true }
    expect(begin({ verification: v })).toEqual({ ok: false, denial: 'second_factor_required' })
    expect(begin({ verification: { ...v, secondFactorPassed: true } }).ok).toBe(true)
  })
  it('refuses a second request while one is live', () => {
    expect(begin({ hasLiveRequestOrGrant: true }).ok).toBe(false)
  })
  it('locks the action for 24 hours after three failures in an hour', () => {
    let fails: number[] = []
    for (const dt of [0, 10, 20]) fails = recordVerificationFailure(fails, T0 + dt * 60_000)
    const now = T0 + 25 * 60_000
    expect(lockoutEndsAt(fails, now)).toBe(T0 + 20 * 60_000 + 24 * 3_600_000)
    expect(
      begin({ now, verification: { ...goodVerification, lastAuthAt: now, recentFailures: fails } }),
    ).toEqual({ ok: false, denial: 'locked_out' })
    // after the lock the nominee can ask again
    const later = T0 + 20 * 60_000 + 24 * 3_600_000
    expect(lockoutEndsAt(fails, later)).toBeNull()
  })
  it('does not lock for failures spread over more than an hour', () => {
    const fails = [T0, T0 + 40 * 60_000, T0 + 80 * 60_000]
    expect(lockoutEndsAt(fails, T0 + 90 * 60_000)).toBeNull()
  })
})

describe('the clock, cancelling and early approval (ENC-152, ENC-153)', () => {
  it('computes the remaining time from the server clock and never below zero', () => {
    const r = waiting()
    expect(remainingMs(r, T0)).toBe(3 * DAY)
    expect(remainingMs(r, T0 + 4 * DAY)).toBe(0)
    expect(requestState(r, T0 + 3 * DAY - 1)).toBe('waiting')
    expect(requestState(r, T0 + 3 * DAY)).toBe('unlocked')
  })
  it('labels the remaining time in whole days, then hours, then minutes', () => {
    expect(emergencyRemainingLabel(3 * DAY + 5)).toEqual({ unit: 'day', count: 3 })
    expect(emergencyRemainingLabel(30 * 3_600_000)).toEqual({ unit: 'hour', count: 30 })
    expect(emergencyRemainingLabel(90 * 60_000)).toEqual({ unit: 'hour', count: 1 })
    expect(emergencyRemainingLabel(30 * 60_000)).toEqual({ unit: 'minute', count: 30 })
  })
  it('lets only the owner cancel, and keeps the relationship', () => {
    const r = waiting()
    expect(cancelRequest(r, 'nom', T0 + 1)).toEqual({ ok: false, denial: 'not_owner' })
    const c = cancelRequest(r, 'owner', T0 + 1)
    expect(c.ok).toBe(true)
    if (!c.ok) return
    expect(requestState(c.value, T0 + 2)).toBe('cancelled')
    expect(c.value.accessId).toBe(r.accessId)
    // a cancelled request cannot resume or be cancelled again
    expect(cancelRequest(c.value, 'owner', T0 + 3)).toEqual({ ok: false, denial: 'not_pending' })
    expect(approveEarly(c.value, 'owner', T0 + 3)).toEqual({ ok: false, denial: 'not_pending' })
    expect(openGrant(c.value, 'g', 'nom', T0 + 10 * DAY)).toEqual({
      ok: false,
      denial: 'not_pending',
    })
  })
  it('refuses to cancel once the request has unlocked', () => {
    expect(cancelRequest(waiting(), 'owner', T0 + 3 * DAY)).toEqual({
      ok: false,
      denial: 'already_granted',
    })
  })
  it('lets the owner approve early, which ends the wait', () => {
    const r = waiting()
    expect(approveEarly(r, 'nom', T0 + 1)).toEqual({ ok: false, denial: 'not_owner' })
    const a = approveEarly(r, 'owner', T0 + 1)
    expect(a.ok).toBe(true)
    if (a.ok) {
      expect(requestState(a.value, T0 + 2)).toBe('approved')
      expect(remainingMs(a.value, T0 + 2)).toBe(0)
    }
  })
  it('notes three cancellations inside 90 days', () => {
    const cancels = [T0 - 80 * DAY, T0 - 40 * DAY, T0 - DAY]
    expect(repeatRequestNote(cancels, T0)).toBe(true)
    expect(repeatRequestNote([T0 - 100 * DAY, T0 - 40 * DAY, T0 - DAY], T0)).toBe(false)
    expect(repeatRequestNote(cancels.slice(1), T0)).toBe(false)
  })
})

describe('the grant (ENC-154, ENC-156)', () => {
  it('opens only after the period, or an early approval, and only for the nominee', () => {
    const r = waiting()
    expect(openGrant(r, 'g', 'nom', T0 + DAY)).toEqual({ ok: false, denial: 'still_waiting' })
    expect(openGrant(r, 'g', 'owner', T0 + 4 * DAY)).toEqual({ ok: false, denial: 'not_nominee' })
    const g = openGrant(r, 'g', 'nom', T0 + 3 * DAY)
    expect(g.ok).toBe(true)
    const early = approveEarly(r, 'owner', T0 + 1)
    if (early.ok) expect(openGrant(early.value, 'g2', 'nom', T0 + 2).ok).toBe(true)
  })
  it('lasts 30 days, shows its end, and the owner can end it now without rotating the key', () => {
    const g = openGrant(waiting(), 'g', 'nom', T0 + 3 * DAY)
    if (!g.ok) throw new Error('setup')
    const grant = g.value
    expect(grant.expiresAt - grant.grantedAt).toBe(EMERGENCY_GRANT_DAYS * DAY)
    expect(grantState(grant, grant.grantedAt + 29 * DAY)).toBe('active')
    expect(grantState(grant, grant.grantedAt + 30 * DAY)).toBe('expired')
    expect(endGrant(grant, 'nom', grant.grantedAt + 1)).toEqual({ ok: false, denial: 'not_owner' })
    const ended = endGrant(grant, 'owner', grant.grantedAt + DAY)
    expect(ended.ok).toBe(true)
    if (!ended.ok) return
    expect(ended.value.rotatesKey).toBe(false)
    expect(ended.value.rotationEntry).toBe('ENC-063')
    expect(grantState(ended.value.grant, grant.grantedAt + DAY + 1)).toBe('ended')
    expect(endGrant(ended.value.grant, 'owner', grant.grantedAt + 2 * DAY).ok).toBe(false)
  })
})

describe('the nominee session sees the vault only (ENC-155)', () => {
  const tenNonVaultRoutes = [
    '/api/workspaces',
    '/api/notifications',
    '/api/settings',
    '/api/sessions',
    '/api/account',
    '/api/pages',
    '/api/review',
    '/api/groups',
    '/api/billing',
    '/settings/security',
  ]
  it('answers not-found for ten named non-vault routes', () => {
    for (const path of tenNonVaultRoutes)
      expect(routeAccess('nominee', path), path).toBe('not_found')
  })
  it('allows the vault and ending the session', () => {
    for (const path of ['/vault', '/vault/item/3', '/api/vault/items', '/api/session/end']) {
      expect(routeAccess('nominee', path), path).toBe('allow')
    }
  })
  it('does not let a look-alike prefix or a dot-dot path through', () => {
    for (const path of [
      '/vaultx',
      '/api/vaults',
      '/api/vault/../workspaces',
      '//api//workspaces',
    ]) {
      expect(routeAccess('nominee', path), path).toBe('not_found')
    }
  })
  it('hides the emergency, unlock-method, recovery and rotation routes inside the vault', () => {
    for (const path of [
      '/api/vault/emergency',
      '/api/vault/emergency/invite',
      '/api/vault/unlock-method',
      '/api/vault/recovery',
      '/api/vault/rotate',
    ]) {
      expect(routeAccess('nominee', path), path).toBe('not_found')
    }
  })
  it('leaves the owner unrestricted', () => {
    expect(routeAccess('owner', '/api/workspaces')).toBe('allow')
  })
  it('is read-only and cannot name a further nominee', () => {
    for (const m of ['GET', 'head', 'OPTIONS']) expect(methodAllowed('nominee', m).ok).toBe(true)
    for (const m of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      expect(methodAllowed('nominee', m)).toEqual({ ok: false, denial: 'read_only' })
      expect(methodAllowed('owner', m).ok).toBe(true)
    }
    expect(mayNameNominee('nominee')).toEqual({ ok: false, denial: 'chained_nominee' })
    expect(mayNameNominee('owner').ok).toBe(true)
  })
})

describe('what the server keeps and the record (ENC-158, ENC-159)', () => {
  it('lists four stored and four never-stored things', () => {
    expect(EMERGENCY_STORED).toHaveLength(4)
    expect(EMERGENCY_NEVER_STORED).toHaveLength(4)
    for (const s of EMERGENCY_STORED) expect(EMERGENCY_NEVER_STORED).not.toContain(s as never)
  })
  it('flags key-material field names and passes the stored ones', () => {
    for (const k of [
      'data_key',
      'dataKey',
      'passphrase',
      'recovery_key',
      'unwrapped_key',
      'plaintext',
    ]) {
      expect(holdsKeyMaterial({ [k]: 'x' }), k).toBe(true)
    }
    for (const k of [
      'wrapped_key',
      'nominee_public_key_ref',
      'waiting_days',
      'unlocks_at',
      'state',
    ]) {
      expect(holdsKeyMaterial({ [k]: 'x' }), k).toBe(false)
    }
  })
  it('records ten steps and refuses a row with key material', () => {
    expect(EMERGENCY_STEPS).toHaveLength(10)
    const good = {
      id: 'e1',
      accessId: 'a',
      requestId: 'r',
      step: 'granted' as const,
      actor: 'nom',
      at: T0,
    }
    const rec = recordEmergencyEvent(good)
    expect(rec.ok && rec.value).toEqual(good)
    expect(recordEmergencyEvent({ ...good, data_key: 'abc' })).toEqual({
      ok: false,
      denial: 'key_material',
    })
  })
  it('tells the nominee at every step and the owner at the start and when opened', () => {
    for (const s of EMERGENCY_STEPS) expect(noticeRecipients(s).nominee, s).toBe(true)
    expect(noticeRecipients('request_started').owner).toBe(true)
    expect(noticeRecipients('opened').owner).toBe(true)
    expect(noticeRecipients('nominee_added').owner).toBe(false)
  })
  it('lets two people read the record and sends each notice once', () => {
    expect(mayReadRecord('owner', 'owner', 'nom')).toBe(true)
    expect(mayReadRecord('nom', 'owner', 'nom')).toBe(true)
    expect(mayReadRecord('support', 'owner', 'nom')).toBe(false)
    expect(noticeKey('a', 'r', 'granted')).toBe(noticeKey('a', 'r', 'granted'))
    expect(noticeKey('a', 'r', 'granted')).not.toBe(noticeKey('a', 'r', 'opened'))
    expect(noticeKey('a', null, 'nominee_added')).toBe('a:-:nominee_added')
  })
})

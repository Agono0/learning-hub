import { describe, expect, it } from 'vitest'
import {
  STILL_WORKS,
  SUSPENSION_REASONS,
  WHO_CAN_LIFT,
  banner,
  canRead,
  canStartDeletion,
  canWriteHosted,
  liftLegalHold,
  memberDeleteRefusal,
  noticeForMember,
  operatorHoldView,
  retentionPaused,
  setLegalHold,
  stateNotice,
  type Suspension,
} from '../src/workspace/suspension'

const now = 1_766_000_000_000
const suspension = (over: Partial<Suspension> = {}): Suspension => ({
  reason: 'billing-failure',
  sinceMs: now,
  endsAtMs: null,
  ...over,
})

describe('a suspension stops growth and keeps access (SUS-001)', () => {
  it('refuses a hosted write and never a read', () => {
    expect(canWriteHosted(suspension())).toBe(false)
    expect(canWriteHosted(null)).toBe(true)
    expect(canRead()).toBe(true)
  })

  it('cannot be deleted while suspended', () => {
    expect(canStartDeletion(suspension(), null)).toBe(false)
    expect(canStartDeletion(null, null)).toBe(true)
  })

  it('has four reasons, each with a named lifter', () => {
    expect(SUSPENSION_REASONS).toHaveLength(4)
    expect(WHO_CAN_LIFT['owner-request']).toBe('owner')
    expect(WHO_CAN_LIFT['billing-failure']).toBe('billing')
    expect(WHO_CAN_LIFT['reported-abuse']).toBe('operator')
  })
})

describe('a legal hold (SUS-002)', () => {
  it('needs an end date or an explicit open-ended flag, and an authority reference', () => {
    expect(
      setLegalHold({ authorityRef: 'case-1', endsAtMs: null, openEnded: false, nowMs: now }),
    ).toMatchObject({ ok: false, reason: 'no-end-and-not-open' })
    expect(
      setLegalHold({ authorityRef: '  ', endsAtMs: now, openEnded: false, nowMs: now }),
    ).toMatchObject({
      ok: false,
      reason: 'empty-authority',
    })
    const ok = setLegalHold({ authorityRef: 'case-1', endsAtMs: null, openEnded: true, nowMs: now })
    expect(ok.ok).toBe(true)
  })

  it('pauses retention while it is in force, and blocks deletion', () => {
    const hold = { authorityRef: 'case-1', endsAtMs: now + 1000, openEnded: false, sinceMs: now }
    expect(retentionPaused(hold, now)).toBe(true)
    expect(retentionPaused(hold, now + 2000)).toBe(false)
    expect(retentionPaused(null, now)).toBe(false)
    expect(canStartDeletion(null, hold)).toBe(false)
  })

  it('refuses a member delete without disclosing the authority', () => {
    const hold = { authorityRef: 'case-1', endsAtMs: null, openEnded: true, sinceMs: now }
    const refusal = memberDeleteRefusal(hold)
    expect(refusal).toContain('legal hold')
    expect(refusal).not.toContain('case-1')
    expect(memberDeleteRefusal(null)).toBeNull()
    expect(operatorHoldView(hold).authorityRef).toBe('case-1')
  })

  it('states the catch-up when lifted', () => {
    const hold = { authorityRef: 'case-1', endsAtMs: null, openEnded: true, sinceMs: now }
    const lift = liftLegalHold(hold, now + 5000)
    expect(lift.resumesAtMs).toBe(now + 5000)
    expect(lift.catchUpStated).toMatch(/from today forward/)
  })
})

describe('the notice (SUS-003)', () => {
  it('names the state, the reason in plain words, what still works and the end', () => {
    const b = banner(suspension({ reason: 'reported-abuse', endsAtMs: now + 86_400_000 }), null)
    const notice = stateNotice(b)
    expect(notice).not.toBeNull()
    if (!notice) return
    expect(notice.body).toContain('suspended')
    expect(notice.body).toContain('reported abuse')
    for (const w of STILL_WORKS) expect(notice.body).toContain(w)
    expect(notice.body).toMatch(/ends on \d{4}-\d{2}-\d{2}/)
    expect(notice.oncePerChange).toBe(true)
  })

  it('says plainly when there is no end date and names no amount or member', () => {
    const notice = stateNotice(banner(suspension(), null))
    expect(notice?.body).toContain('No end date')
    expect(notice?.body).not.toMatch(/\d+ (usd|eur|egp)/i)
  })

  it('is not sent to a member who joined during the state, and none is sent when active', () => {
    const b = banner(suspension(), null)
    expect(noticeForMember({ joinedAtMs: now + 1, stateSinceMs: now, next: b })).toBeNull()
    expect(noticeForMember({ joinedAtMs: now - 1, stateSinceMs: now, next: b })).not.toBeNull()
    expect(stateNotice(banner(null, null))).toBeNull()
  })
})

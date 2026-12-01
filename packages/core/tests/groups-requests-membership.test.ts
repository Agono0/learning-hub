import { describe, expect, it } from 'vitest'
import {
  canLeave,
  canRejoinWithoutInvite,
  hasGroupAccess,
  leaveGroup,
  leaveSummary,
  type Member,
} from '../src/groups/membership'
import {
  REQUEST_EXPIRY_MS,
  approverView,
  createRequest,
  decideRequest,
  effectiveState,
  requesterMessage,
} from '../src/groups/requests'

const base = { id: 'r1', groupId: 'g', userId: 'u1', inviteId: 'i1', role: 'member' as const }

describe('join requests', () => {
  it('allows one pending request per person per group', () => {
    const first = createRequest(base, [], 0)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(createRequest({ ...base, id: 'r2' }, [first.request], 10)).toEqual({
      ok: false,
      error: { code: 'already_pending', requestId: 'r1' },
    })
    expect(createRequest({ ...base, id: 'r3', userId: 'u2' }, [first.request], 10).ok).toBe(true)
  })
  it('expires after 14 days and then allows a new request', () => {
    const r = createRequest(base, [], 0)
    if (!r.ok) throw new Error('x')
    expect(effectiveState(r.request, REQUEST_EXPIRY_MS - 1)).toBe('pending')
    expect(effectiveState(r.request, REQUEST_EXPIRY_MS)).toBe('expired')
    expect(createRequest({ ...base, id: 'r4' }, [r.request], REQUEST_EXPIRY_MS).ok).toBe(true)
    expect(requesterMessage(r.request, REQUEST_EXPIRY_MS)).toContain('expired')
  })
  it('only the leader or an officer decides, and records who and when', () => {
    const r = createRequest(base, [], 0)
    if (!r.ok) throw new Error('x')
    expect(decideRequest(r.request, 'approved', { userId: 'm', role: 'member' }, 5)).toEqual({
      ok: false,
      error: { code: 'not_allowed' },
    })
    const done = decideRequest(r.request, 'approved', { userId: 'boss', role: 'leader' }, 5)
    expect(done.ok && done.request).toMatchObject({
      state: 'approved',
      decidedBy: 'boss',
      decidedAt: 5,
    })
    expect(done.ok && done.joinRole).toBe('member')
    if (done.ok) {
      expect(
        decideRequest(done.request, 'declined', { userId: 'o', role: 'officer' }, 6),
      ).toMatchObject({
        ok: false,
        error: { code: 'not_pending' },
      })
    }
  })
  it('states a decline plainly and gives a reason only if one was chosen', () => {
    const r = createRequest(base, [], 0)
    if (!r.ok) throw new Error('x')
    const plain = decideRequest(r.request, 'declined', { userId: 'o', role: 'officer' }, 1)
    const reasoned = decideRequest(
      r.request,
      'declined',
      { userId: 'o', role: 'officer' },
      1,
      'group is full',
    )
    expect(plain.ok && requesterMessage(plain.request, 2)).toBe('Your request was declined.')
    expect(reasoned.ok && requesterMessage(reasoned.request, 2)).toContain('group is full')
  })
  it('shows the approver only a name, the invite and the time', () => {
    const r = createRequest(base, [], 7)
    if (!r.ok) throw new Error('x')
    expect(Object.keys(approverView(r.request, 'Sam')).sort()).toEqual([
      'displayName',
      'inviteId',
      'requestId',
      'requestedAt',
    ])
  })
})

describe('leaving a group', () => {
  const members: Member[] = [
    { userId: 'lead', role: 'leader', leftAt: null },
    { userId: 'a', role: 'member', leftAt: null },
  ]
  it('keeps the sole leader in until a successor is named', () => {
    expect(canLeave(members, 'lead')).toEqual({ code: 'sole_leader', mustNameSuccessor: true })
    expect(leaveGroup(members, 'lead', 1).ok).toBe(false)
    expect(leaveGroup(members, 'lead', 1, 'ghost').ok).toBe(false)
    const ok = leaveGroup(members, 'lead', 1, 'a')
    expect(ok.ok && ok.members.find((m) => m.userId === 'a')?.role).toBe('leader')
    expect(ok.ok && hasGroupAccess(ok.members, 'lead')).toBe(false)
  })
  it('lets a member leave and ends access on the next check', () => {
    const r = leaveGroup(members, 'a', 9)
    expect(r.ok && hasGroupAccess(r.members, 'a')).toBe(false)
    expect(canLeave(members, 'nobody')).toEqual({ code: 'not_a_member' })
  })
  it('lets one of two leaders leave', () => {
    const two = [...members, { userId: 'co', role: 'leader' as const, leftAt: null }]
    expect(canLeave(two, 'lead')).toBeNull()
  })
  it('lists what stays and what goes, and never rejoins without an invite', () => {
    const s = leaveSummary()
    expect(s.stays.length).toBeGreaterThan(0)
    expect(s.goes).toHaveLength(1)
    expect(canRejoinWithoutInvite()).toBe(false)
  })
})

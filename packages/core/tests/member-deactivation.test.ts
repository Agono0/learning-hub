import { describe, expect, it } from 'vitest'
import { countSeats } from '../src/plans'
import {
  DEACTIVATED_SEAT_RULE,
  DEACTIVATION_CONSEQUENCES,
  bylineMark,
  deactivationNotice,
  decideDeactivation,
  decideReactivation,
  longDeactivationMarker,
  type DeactivationMember,
} from '../src/workspace'
import { decideInviteCreate } from '../src/workspace/invite'

const member = (over: Partial<DeactivationMember> = {}): DeactivationMember => ({
  id: 'm1',
  workspaceId: 'w1',
  email: 'm1@x.test',
  displayName: 'M',
  role: 'editor',
  state: 'active',
  lastActivityDate: null,
  joinedAt: '2026-01-01T00:00:00.000Z',
  removedAt: null,
  deactivatedAt: null,
  ...over,
})
const owner = member({ id: 'o1', role: 'owner' })

describe('decideDeactivation (DAC-001)', () => {
  it('lets an owner deactivate an active member and keeps an optional trimmed reason', () => {
    expect(decideDeactivation({ actor: owner, target: member(), reason: '  on leave ' })).toEqual({
      ok: true,
      reason: 'on leave',
    })
    expect(decideDeactivation({ actor: owner, target: member(), reason: '   ' })).toEqual({
      ok: true,
      reason: null,
    })
  })
  it('is owner-only', () => {
    const admin = member({ id: 'a1', role: 'admin' })
    expect(decideDeactivation({ actor: admin, target: member() }).ok).toBe(false)
  })
  it('refuses self, owners, invited, already deactivated, removed and over-long reasons', () => {
    expect(decideDeactivation({ actor: owner, target: owner }).ok).toBe(false)
    expect(
      decideDeactivation({ actor: owner, target: member({ id: 'o2', role: 'owner' }) }).ok,
    ).toBe(false)
    expect(decideDeactivation({ actor: owner, target: member({ state: 'invited' }) }).ok).toBe(
      false,
    )
    const done = decideDeactivation({
      actor: owner,
      target: member({ state: 'suspended', deactivatedAt: '2026-02-01T00:00:00.000Z' }),
    })
    expect(done).toEqual({ ok: false, reason: 'that member is already deactivated' })
    expect(decideDeactivation({ actor: owner, target: member({ removedAt: 'x' }) }).ok).toBe(false)
    expect(decideDeactivation({ actor: owner, target: member(), reason: 'x'.repeat(501) }).ok).toBe(
      false,
    )
  })
})

describe('decideReactivation (DAC-003)', () => {
  const off = member({ state: 'suspended', deactivatedAt: '2026-02-01T00:00:00.000Z' })
  it('lifts only a deactivation, never another suspension', () => {
    expect(decideReactivation({ actor: owner, target: off }).ok).toBe(true)
    expect(decideReactivation({ actor: owner, target: member({ state: 'suspended' }) }).ok).toBe(
      false,
    )
    expect(decideReactivation({ actor: owner, target: member() }).ok).toBe(false)
    expect(decideReactivation({ actor: member({ id: 'a', role: 'admin' }), target: off }).ok).toBe(
      false,
    )
  })
})

describe('marks, notice and the seat rule', () => {
  const off = member({ state: 'suspended', deactivatedAt: '2026-02-01T00:00:00.000Z' })
  it('marks the byline and a long deactivation, and not an active member', () => {
    expect(bylineMark(off)).toBe('deactivated')
    expect(bylineMark(member())).toBeNull()
    expect(longDeactivationMarker(off, '2026-02-10T00:00:00.000Z')).toBeNull()
    expect(longDeactivationMarker(off, '2026-06-01T00:00:00.000Z')?.days).toBeGreaterThanOrEqual(90)
  })
  it('the notice names the workspace, never the reason or the actor, and names data rights on deactivation', () => {
    const n = deactivationNotice({ workspaceName: 'Design', change: 'deactivated' })
    expect(n.params).toEqual({ workspace: 'Design' })
    expect(n.mentions).toEqual({ reason: false, actor: false, dataRights: true })
    expect(
      deactivationNotice({ workspaceName: 'D', change: 'reactivated' }).mentions.dataRights,
    ).toBe(false)
  })
  it('names the four consequences in order', () => {
    expect(DEACTIVATION_CONSEQUENCES).toHaveLength(4)
  })
  it('the written seat rule agrees with countSeats for a suspended member', () => {
    const { count } = countSeats([
      {
        id: 'm1',
        role: 'editor',
        guest: false,
        inviteAccepted: true,
        suspended: true,
        removed: false,
      },
    ])
    expect(count).toBe(1)
    expect(DEACTIVATED_SEAT_RULE).toMatch(/still counts as a seat/)
  })
})

describe('inviting a deactivated address (DAC-003 rule 4)', () => {
  it('is refused with a note pointing at reactivation', () => {
    const d = decideInviteCreate({
      email: 'm1@x.test',
      role: 'editor',
      now: '2026-03-01T00:00:00.000Z',
      existingMember: { state: 'suspended', deactivated: true },
      pendingInvite: false,
    })
    expect(d.ok).toBe(false)
    if (!d.ok) expect(d.reason).toMatch(/reactivate/)
  })
})

import { describe, expect, it } from 'vitest'
import {
  PLACE_DERIVATION,
  UNFAMILIAR_SESSION_ACTIONS,
  adminActionsCompared,
  adminEndMemberSessions,
  adminSessionSummary,
  endAllChoices,
  endAllConfirmation,
  endAllSessions,
  endSession,
  listOwnSessions,
  sessionUsable,
  type SessionRow,
} from '../src/auth/sessions'

function session(over: Partial<SessionRow> = {}): SessionRow {
  return {
    id: 's1',
    memberId: 'm1',
    deviceDesc: 'Firefox on Linux',
    approxPlace: 'Cairo, EG',
    signedInAt: '2026-06-01T08:00:00Z',
    lastActiveAt: '2026-06-01T09:00:00Z',
    endedAt: null,
    ...over,
  }
}

describe('member sessions (DVC-001 to DVC-003)', () => {
  it('lists both sessions of a member with the current one marked, and nothing of anyone else', () => {
    const view = listOwnSessions({
      memberId: 'm1',
      currentSessionId: 's1',
      sessions: [
        session(),
        session({ id: 's2', deviceDesc: 'Safari on iPhone' }),
        session({ id: 's3', memberId: 'm2' }),
      ],
    })
    expect(view.rows.map((r) => r.id)).toEqual(['s1', 's2'])
    expect(view.currentMarked).toBe(true)
    expect(view.rows.filter((r) => r.current).map((r) => r.id)).toEqual(['s1'])
    expect(view.rows[0].deviceDesc).toBe('Firefox on Linux')
    expect(view.rows[0].signedInAt).toBe('2026-06-01T08:00:00Z')
    expect(view.rows[0].lastActiveAt).toBe('2026-06-01T09:00:00Z')
    expect(view.placeNote).toBe(PLACE_DERIVATION)
  })

  it('states how the place is derived and how wrong it can be', () => {
    expect(PLACE_DERIVATION).toContain('rough guess')
    expect(PLACE_DERIVATION).toContain('wrong by a city or more')
  })

  it('drops a session that ended elsewhere on the next load, and refuses it afterwards', () => {
    const ended = session({ id: 's2', endedAt: '2026-06-01T10:00:00Z' })
    const view = listOwnSessions({
      memberId: 'm1',
      currentSessionId: 's1',
      sessions: [session(), ended],
    })
    expect(view.rows.map((r) => r.id)).toEqual(['s1'])
    expect(sessionUsable(ended).usable).toBe(false)
    expect(sessionUsable(ended).reason).toContain('Sign in again')
  })

  it('links sign-out and the password change on an unfamiliar row', () => {
    const view = listOwnSessions({ memberId: 'm1', currentSessionId: 's1', sessions: [session()] })
    expect(view.rows[0].actions.map((a) => a.action)).toEqual(
      UNFAMILIAR_SESSION_ACTIONS.map((a) => a.action),
    )
    expect(view.rows[0].actions.find((a) => a.action === 'change your password')?.why).toContain(
      'does not change a password',
    )
  })

  it('refuses to end a session that belongs to another member', () => {
    const refused = endSession({
      memberId: 'm1',
      session: session({ memberId: 'm2' }),
      at: '2026-06-01T10:00:00Z',
    })
    expect(refused.ok).toBe(false)
    expect(refused.reason).toContain('does not belong to you')
  })

  it('ends all sessions and keeps the current one only when asked', () => {
    const sessions = [session(), session({ id: 's2' }), session({ id: 's3' })]
    const kept = endAllSessions({
      memberId: 'm1',
      currentSessionId: 's1',
      keepCurrent: true,
      at: '2026-06-01T10:00:00Z',
      sessions,
    })
    expect(kept.endedIds).toEqual(['s2', 's3'])
    expect(kept.keptId).toBe('s1')
    const all = endAllSessions({
      memberId: 'm1',
      currentSessionId: 's1',
      keepCurrent: false,
      at: '2026-06-01T10:00:00Z',
      sessions,
    })
    expect(all.endedIds).toEqual(['s1', 's2', 's3'])
    expect(all.keptId).toBeNull()
    expect(endAllChoices()).toHaveLength(2)
    expect(endAllChoices()[1].consequence).toContain('sign in again here')
  })

  it('says signing out is not enough and links the password change in the worried case', () => {
    const confirmation = endAllConfirmation({
      keptCurrent: false,
      passwordChangeLink: '/account/password',
    })
    expect(confirmation.line).toContain('Signed out on every device')
    expect(confirmation.line).toContain('Signing out does not change your password')
    expect(confirmation.link).toBe('/account/password')
  })

  it('gives an admin counts and times, never places or devices', () => {
    const summary = adminSessionSummary({
      memberId: 'm1',
      sessions: [session(), session({ id: 's2', lastActiveAt: '2026-06-01T11:00:00Z' })],
    })
    expect(summary.activeCount).toBe(2)
    expect(summary.lastActiveAt).toBe('2026-06-01T11:00:00Z')
    expect(summary.showsPlaces).toBe(false)
    expect(summary.showsDevices).toBe(false)
  })

  it("ends a member's sessions with a reason, an audit row and an email naming the workspace", () => {
    const ended = adminEndMemberSessions({
      workspaceName: 'Nile Study',
      adminId: 'a1',
      targetMemberId: 'm1',
      targetIsLastOwner: false,
      reason: 'laptop left at the airport',
      at: '2026-06-01T12:00:00Z',
      sessions: [session(), session({ id: 's2' })],
    })
    expect(ended.ok).toBe(true)
    if (!ended.ok) throw new Error('expected success')
    expect(ended.endedCount).toBe(2)
    expect(ended.audit.reason).toBe('laptop left at the airport')
    expect(ended.audit.endedCount).toBe(2)
    expect(ended.memberEmail.line).toContain('Nile Study')
    expect(ended.memberEmail.line).toContain('laptop left at the airport')
  })

  it('refuses an empty reason and refuses the last owner with the transfer path', () => {
    const noReason = adminEndMemberSessions({
      workspaceName: 'Nile Study',
      adminId: 'a1',
      targetMemberId: 'm1',
      targetIsLastOwner: false,
      reason: '   ',
      at: '2026-06-01T12:00:00Z',
      sessions: [session()],
    })
    expect(noReason.ok).toBe(false)
    const lastOwner = adminEndMemberSessions({
      workspaceName: 'Nile Study',
      adminId: 'a1',
      targetMemberId: 'm1',
      targetIsLastOwner: true,
      reason: 'offboarding',
      at: '2026-06-01T12:00:00Z',
      sessions: [session()],
    })
    expect(lastOwner.ok).toBe(false)
    if (lastOwner.ok) throw new Error('expected a refusal')
    expect(lastOwner.reason).toContain('last owner')
    expect(lastOwner.path).toContain('Transfer ownership')
  })

  it('keeps ending sessions and suspending a member as two stated actions', () => {
    const compared = adminActionsCompared()
    expect(compared.map((c) => c.action)).toEqual(['End sessions', 'Suspend member'])
    expect(compared[0].does).toContain('sign in again')
    expect(compared[1].does).toContain('until an admin lifts it')
  })
})

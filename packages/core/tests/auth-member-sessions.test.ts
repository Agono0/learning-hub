/**
 * Member sessions (DVC-001 to DVC-003, spec 15.26), on the module the routes actually reach.
 *
 * These cases used to import from `auth/sessions`, a second implementation of the same rules
 * on a different row (`SessionRow` with `memberId` and `endedAt`). The rules now live in
 * `auth/session` on `AuthSession` (`actorId` and `revokedAt`), so the fixture is that row.
 * Three cases whose subject was the duplicate now assert the live function that carries the
 * same rule: `listSessions` for the list, `sessionUsable`/`sessionState` for "an ended row is
 * not usable", `canEndSession` for "not someone else's session".
 */
import { describe, expect, it } from 'vitest'
import {
  PLACE_DERIVATION,
  UNFAMILIAR_SESSION_ACTIONS,
  adminActionsCompared,
  adminEndMemberSessions,
  adminSessionSummary,
  canEndSession,
  endAllChoices,
  endAllConfirmation,
  endAllSessions,
  listSessions,
  sessionState,
  sessionUsable,
  type AuthSession,
} from '../src/auth/session'

const NOW = Date.parse('2026-06-01T12:00:00Z')

const session = (over: Partial<AuthSession> = {}): AuthSession => ({
  id: 's1',
  actorId: 'm1',
  kind: 'browser',
  deviceLabel: 'Firefox on Linux',
  region: 'Cairo, EG',
  createdAt: '2026-06-01T08:00:00Z',
  lastSeenAt: '2026-06-01T09:00:00Z',
  absoluteExpiresAt: '2026-07-01T08:00:00Z',
  revokedAt: null,
  revokedReason: null,
  persistent: false,
  ...over,
})

describe('member sessions (DVC-001 to DVC-003)', () => {
  it('lists the sessions it is given, newest first, with the current one marked by id', () => {
    const list = listSessions(
      [session(), session({ id: 's2', lastSeenAt: '2026-06-01T10:00:00Z' })],
      's1',
      NOW,
    )
    expect(list.rows.map((r) => r.id)).toEqual(['s2', 's1'])
    expect(list.currentId).toBe('s1')
    expect(list.rows.filter((r) => r.current).map((r) => r.id)).toEqual(['s1'])
    expect(list.rows[0].deviceLabel).toBe('Firefox on Linux')
    expect(list.rows[0].createdAt).toBe('2026-06-01T08:00:00Z')
    expect(list.rows[0].lastSeenAt).toBe('2026-06-01T10:00:00Z')
    expect(list.capped).toBe(false)
  })

  it('states how the place is derived and how wrong it can be', () => {
    expect(PLACE_DERIVATION).toContain('rough guess')
    expect(PLACE_DERIVATION).toContain('wrong by a city or more')
  })

  it('refuses a session that ended elsewhere, and keeps it in the list as revoked', () => {
    const ended = session({ id: 's2', revokedAt: '2026-06-01T10:00:00Z' })
    expect(sessionUsable(ended).usable).toBe(false)
    expect(sessionUsable(ended).reason).toContain('Sign in again')
    expect(sessionState(ended, NOW)).toBe('revoked')
    const list = listSessions([session(), ended], 's1', NOW)
    expect(list.rows.find((r) => r.id === 's2')?.state).toBe('revoked')
  })

  it('carries sign-out and the password change as the remedy for an unfamiliar row', () => {
    expect(UNFAMILIAR_SESSION_ACTIONS.map((a) => a.action)).toEqual([
      'sign out this session',
      'change your password',
    ])
    expect(
      UNFAMILIAR_SESSION_ACTIONS.find((a) => a.action === 'change your password')?.why,
    ).toContain('does not change a password')
  })

  it('refuses to end a session that belongs to another member', () => {
    expect(canEndSession(session({ actorId: 'm2' }), 'm1')).toBe(false)
    expect(canEndSession(session(), 'm1')).toBe(true)
  })

  it('ends all sessions and keeps the current one only when asked', () => {
    const sessions = [session(), session({ id: 's2' }), session({ id: 's3' })]
    const kept = endAllSessions({
      actorId: 'm1',
      currentSessionId: 's1',
      keepCurrent: true,
      at: '2026-06-01T10:00:00Z',
      sessions,
    })
    expect(kept.endedIds).toEqual(['s2', 's3'])
    expect(kept.keptId).toBe('s1')
    const all = endAllSessions({
      actorId: 'm1',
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
      actorId: 'm1',
      sessions: [session(), session({ id: 's2', lastSeenAt: '2026-06-01T11:00:00Z' })],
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

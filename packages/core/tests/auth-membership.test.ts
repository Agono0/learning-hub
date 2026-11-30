/**
 * A membership change under the sessions (PRM-355): a downgrade, a promotion and an owner transfer
 * end nothing, a removal ends the sessions that can act in that workspace and leaves sessions bound
 * to another workspace alone, and the notice names the workspace.
 */
import { describe, expect, it } from 'vitest'
import { membershipEffect, sessionsEndedByRemoval, type AuthSession } from '../src/auth/session'

const session = (over: Partial<AuthSession>): AuthSession => ({
  id: 's1',
  actorId: 'u1',
  kind: 'browser',
  deviceLabel: 'Chrome on Windows',
  region: 'Cairo',
  createdAt: '2026-06-30T10:00:00.000Z',
  lastSeenAt: '2026-06-30T11:00:00.000Z',
  absoluteExpiresAt: '2026-07-30T10:00:00.000Z',
  revokedAt: null,
  revokedReason: null,
  persistent: false,
  ...over,
})

describe('effect of a change', () => {
  it('keeps sessions on a downgrade, since abilities are checked per request', () => {
    expect(membershipEffect('downgrade', 'Design')).toEqual({
      revoke: false,
      reason: null,
      notice: null,
    })
  })

  it('keeps sessions on a promotion, so new abilities need no new sign-in', () => {
    expect(membershipEffect('promotion', 'Design').revoke).toBe(false)
  })

  it('keeps the previous owner signed in after a transfer', () => {
    expect(membershipEffect('owner_transfer', 'Design').revoke).toBe(false)
  })

  it('ends sessions on a removal and names the workspace', () => {
    const effect = membershipEffect('removal', 'Design')
    expect(effect.revoke).toBe(true)
    expect(effect.reason).toBe('membership_removed')
    expect(effect.notice).toEqual({
      key: 'sessions.revoked.membership',
      params: { workspace: 'Design' },
    })
  })
})

describe('which sessions end', () => {
  it('ends the sessions started in that workspace', () => {
    const ids = sessionsEndedByRemoval(
      [session({ id: 'a', workspaceId: 'w1' }), session({ id: 'b', workspaceId: 'w1' })],
      { actorId: 'u1', workspaceId: 'w1' },
    )
    expect(ids).toEqual(['a', 'b'])
  })

  it('ends an unbound session too, since it can act in the workspace', () => {
    const ids = sessionsEndedByRemoval([session({ id: 'a', workspaceId: null })], {
      actorId: 'u1',
      workspaceId: 'w1',
    })
    expect(ids).toEqual(['a'])
  })

  it('leaves a session bound to another workspace', () => {
    const ids = sessionsEndedByRemoval(
      [session({ id: 'a', workspaceId: 'w2' }), session({ id: 'b', workspaceId: 'w1' })],
      { actorId: 'u1', workspaceId: 'w1' },
    )
    expect(ids).toEqual(['b'])
  })

  it('leaves another person alone', () => {
    const ids = sessionsEndedByRemoval([session({ id: 'a', actorId: 'u2', workspaceId: 'w1' })], {
      actorId: 'u1',
      workspaceId: 'w1',
    })
    expect(ids).toEqual([])
  })

  it('does not end a session twice', () => {
    const ids = sessionsEndedByRemoval(
      [session({ id: 'a', workspaceId: 'w1', revokedAt: '2026-06-30T11:30:00.000Z' })],
      { actorId: 'u1', workspaceId: 'w1' },
    )
    expect(ids).toEqual([])
  })
})

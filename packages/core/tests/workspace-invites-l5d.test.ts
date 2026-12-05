/**
 * Invite states, rate limits, list and audiences (L5d, spec 11 PRM-020,
 * 021, 022, 024, 025).
 */
import { describe, expect, it } from 'vitest'
import {
  AUDIENCE_KINDS,
  INVITE_RATE_PER_PRINCIPAL_PER_HOUR,
  INVITE_RATE_PER_WORKSPACE_PER_DAY,
  audienceKindList,
  decideInviteExtend,
  decideInviteList,
  decideInviteRateLimit,
  resolveInviteViewState,
  workspaceInviteDailyLimit,
  type InviteListRow,
} from '../src/workspace'

const NOW = '2026-12-01T12:00:00.000Z'
const row = (over: Partial<InviteListRow>): InviteListRow => ({
  id: 'i1',
  email: 'a@x.com',
  role: 'editor',
  expiresAt: '2026-12-08T12:00:00.000Z',
  lastSentAt: NOW,
  resendCount: 0,
  extendedAt: null,
  joined: false,
  ...over,
})

describe('invite link states (PRM-021)', () => {
  it('resolves the four states, revoked and accepted outranking expiry', () => {
    const base = { revokedAt: null, acceptedAt: null, expiresAt: '2026-12-08T12:00:00.000Z' }
    expect(resolveInviteViewState(base, NOW)).toBe('acceptable')
    expect(resolveInviteViewState({ ...base, expiresAt: '2026-11-01T00:00:00.000Z' }, NOW)).toBe(
      'expired',
    )
    expect(resolveInviteViewState({ ...base, revokedAt: NOW }, NOW)).toBe('revoked')
    expect(resolveInviteViewState({ ...base, acceptedAt: NOW }, NOW)).toBe('accepted')
    // A revoked-then-expired invite still says revoked: that is what happened.
    expect(
      resolveInviteViewState(
        { revokedAt: NOW, acceptedAt: null, expiresAt: '2026-11-01T00:00:00.000Z' },
        NOW,
      ),
    ).toBe('revoked')
  })
})

describe('invite list (PRM-022 rules 1 and 6)', () => {
  it('orders live rows soonest-expiry first and keeps expired rows apart', () => {
    const view = decideInviteList(
      [
        row({ id: 'later', expiresAt: '2026-12-10T00:00:00.000Z' }),
        row({ id: 'gone', expiresAt: '2026-11-01T00:00:00.000Z' }),
        row({ id: 'sooner', expiresAt: '2026-12-02T00:00:00.000Z' }),
        row({ id: 'joined', joined: true }),
      ],
      NOW,
    )
    expect(view.pending.map((r) => r.id)).toEqual(['sooner', 'joined', 'later'])
    expect(view.expired.map((r) => r.id)).toEqual(['gone'])
    expect(view.pending.find((r) => r.id === 'joined')?.joined).toBe(true)
  })
})

describe('invite extension (PRM-024 rules 3 and 4)', () => {
  it('extends a live invite by seven days exactly once', () => {
    const d = decideInviteExtend({
      expiresAt: '2026-12-05T12:00:00.000Z',
      extendedAt: null,
      revokedAt: null,
      acceptedAt: null,
      now: NOW,
    })
    expect(d).toMatchObject({ ok: true, newExpiresAt: '2026-12-12T12:00:00.000Z' })
    expect(
      decideInviteExtend({
        expiresAt: '2026-12-05T12:00:00.000Z',
        extendedAt: NOW,
        revokedAt: null,
        acceptedAt: null,
        now: NOW,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/already extended/) })
  })

  it('refuses to extend an expired invite (rule 4)', () => {
    expect(
      decideInviteExtend({
        expiresAt: '2026-11-01T00:00:00.000Z',
        extendedAt: null,
        revokedAt: null,
        acceptedAt: null,
        now: NOW,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/cannot be extended/) })
  })
})

describe('invite creation rate limits (PRM-025)', () => {
  it('refuses over the principal hour and the workspace day with a retry delay', () => {
    const over = decideInviteRateLimit({
      principalCountThisHour: INVITE_RATE_PER_PRINCIPAL_PER_HOUR + 1,
      workspaceCountToday: 0,
      workspaceDailyLimit: INVITE_RATE_PER_WORKSPACE_PER_DAY,
      secondsUntilHourReset: 600,
      secondsUntilDayReset: 36000,
    })
    expect(over).toMatchObject({ ok: false, retryAfterSeconds: 600 })
    const overDay = decideInviteRateLimit({
      principalCountThisHour: 0,
      workspaceCountToday: 401,
      workspaceDailyLimit: 400,
      secondsUntilHourReset: 600,
      secondsUntilDayReset: 36000,
    })
    expect(overDay).toMatchObject({ ok: false, retryAfterSeconds: 36000 })
    expect(
      decideInviteRateLimit({
        principalCountThisHour: 0,
        workspaceCountToday: 0,
        workspaceDailyLimit: INVITE_RATE_PER_WORKSPACE_PER_DAY,
        secondsUntilHourReset: 600,
        secondsUntilDayReset: 36000,
      }),
    ).toEqual({ ok: true })
  })

  it('caps an owner-raised workspace limit at ten times the default (rule 5)', () => {
    expect(workspaceInviteDailyLimit(null)).toBe(INVITE_RATE_PER_WORKSPACE_PER_DAY)
    expect(workspaceInviteDailyLimit(500)).toBe(500)
    expect(workspaceInviteDailyLimit(999999)).toBe(INVITE_RATE_PER_WORKSPACE_PER_DAY * 10)
  })
})

describe('audience wording (PRM-020)', () => {
  it('lists the five audiences in catalog order, deduped, never merged', () => {
    expect(AUDIENCE_KINDS).toEqual(['only_you', 'invited', 'link', 'workspace', 'internet'])
    expect(audienceKindList(['link', 'invited', 'link'])).toEqual(['invited', 'link'])
    expect(() => audienceKindList(['nope' as never])).toThrow(/unknown audience/)
  })
})

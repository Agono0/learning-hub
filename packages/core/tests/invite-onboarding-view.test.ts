import { describe, expect, it } from 'vitest'
import {
  INVITE_STALE_AFTER_DAYS,
  ONBOARDING_STEP,
  inviteCounts,
  inviteState,
  inviteSummary,
  inviteViews,
  type InviteRecord,
} from '../src/reporting/invites'

const NOW = Date.UTC(2026, 11, 2, 0, 0, 0)
const DAY = 86_400_000
const daysAgo = (n: number): number => NOW - n * DAY

const invite = (over: Partial<InviteRecord> & { id: string }): InviteRecord => ({
  address: `${over.id}@example.com`,
  createdAtMs: daysAgo(1),
  expiresAtMs: daysAgo(1) + 7 * DAY,
  acceptedAtMs: null,
  revokedAtMs: null,
  ...over,
})

describe('the state of an invite is derived, never stored', () => {
  it('reads pending, accepted, expired and revoked from the dates', () => {
    expect(inviteState(invite({ id: 'a' }), NOW)).toBe('pending')
    expect(inviteState(invite({ id: 'b', acceptedAtMs: daysAgo(2) }), NOW)).toBe('accepted')
    expect(inviteState(invite({ id: 'c', expiresAtMs: daysAgo(1) }), NOW)).toBe('expired')
    expect(inviteState(invite({ id: 'd', revokedAtMs: daysAgo(1) }), NOW)).toBe('revoked')
  })

  it('lets revocation win over an acceptance, so a removed invite is not shown as joined', () => {
    const both = invite({ id: 'e', acceptedAtMs: daysAgo(3), revokedAtMs: daysAgo(1) })
    expect(inviteState(both, NOW)).toBe('revoked')
  })

  it('counts an invite as expired exactly at its expiry instant', () => {
    expect(inviteState(invite({ id: 'f', expiresAtMs: NOW }), NOW)).toBe('expired')
    expect(inviteState(invite({ id: 'g', expiresAtMs: NOW + 1 }), NOW)).toBe('pending')
  })
})

describe('the view an admin reads', () => {
  const invites: InviteRecord[] = [
    invite({ id: 'pending' }),
    invite({ id: 'stale', createdAtMs: daysAgo(INVITE_STALE_AFTER_DAYS + 1) }),
    invite({ id: 'accepted-not-started', acceptedAtMs: daysAgo(2) }),
    invite({ id: 'accepted-started', acceptedAtMs: daysAgo(2) }),
    invite({ id: 'expired', expiresAtMs: daysAgo(1) }),
    invite({ id: 'revoked', revokedAtMs: daysAgo(1) }),
  ]
  const members = [
    { inviteId: 'accepted-not-started', firstSignInAtMs: null },
    { inviteId: 'accepted-started', firstSignInAtMs: daysAgo(1) },
  ]

  it('masks the handle and shows nothing else about the person', () => {
    const views = inviteViews(invites, members, NOW)
    for (const view of views) {
      expect(view.handle).not.toBe(`${view.id}@example.com`)
      expect(view.handle).toContain('@')
      expect(Object.keys(view).sort()).toEqual([
        'ageDays',
        'freesSeat',
        'handle',
        'id',
        'onboarding',
        'stale',
        'state',
      ])
    }
  })

  it('flags a stale pending invite and never a resolved one', () => {
    const views = inviteViews(invites, members, NOW)
    const byId = new Map(views.map((v) => [v.id, v]))
    expect(byId.get('stale')!.stale).toBe(true)
    expect(byId.get('pending')!.stale).toBe(false)
    expect(byId.get('expired')!.stale).toBe(false)
  })

  it('separates not started from not invited', () => {
    const views = inviteViews(invites, members, NOW)
    const byId = new Map(views.map((v) => [v.id, v]))
    expect(byId.get('accepted-not-started')!.onboarding).toBe('not-started')
    expect(byId.get('accepted-started')!.onboarding).toBe('started')
    expect(byId.get('pending')!.onboarding).toBe('not-invited')
    expect(byId.get('expired')!.onboarding).toBe('not-invited')
  })

  it('measures onboarding from the first sign-in, not from the acceptance', () => {
    const late = [invite({ id: 'late', acceptedAtMs: daysAgo(30) })]
    const lateMembers = [{ inviteId: 'late', firstSignInAtMs: null }]
    expect(inviteViews(late, lateMembers, NOW)[0].onboarding).toBe('not-started')
    const signedIn = [{ inviteId: 'late', firstSignInAtMs: NOW }]
    expect(inviteViews(late, signedIn, NOW)[0].onboarding).toBe('started')
    expect(ONBOARDING_STEP).toBe('first successful sign-in')
  })

  it('frees the seat for an expired or revoked invite, and not for a live one', () => {
    const views = inviteViews(invites, members, NOW)
    const byId = new Map(views.map((v) => [v.id, v]))
    expect(byId.get('expired')!.freesSeat).toBe(true)
    expect(byId.get('revoked')!.freesSeat).toBe(true)
    expect(byId.get('pending')!.freesSeat).toBe(false)
    expect(byId.get('accepted-started')!.freesSeat).toBe(false)
  })

  it('keeps the counts and the list in agreement', () => {
    const views = inviteViews(invites, members, NOW)
    const counts = inviteCounts(views)
    expect(counts.total).toBe(views.length)
    expect(counts.pending + counts.accepted + counts.expired + counts.revoked).toBe(counts.total)
    expect(counts.pending).toBe(views.filter((v) => v.state === 'pending').length)
    expect(counts.notStarted).toBe(1)
    expect(counts.stale).toBe(1)
  })

  it('says what it counts, including the empty case', () => {
    expect(inviteSummary([])).toBe('No invites yet.')
    const summary = inviteSummary(inviteViews(invites, members, NOW))
    expect(summary).toContain('6 invites')
    expect(summary).toContain('1 accepted person has not signed in yet')
    expect(summary).toContain(ONBOARDING_STEP)
    expect(summary).toContain('1 pending invite is stale')
  })
})

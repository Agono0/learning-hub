import { describe, expect, it } from 'vitest'
import {
  YOUNG_INVITE_TTL_MS,
  accessRequestsAllowed,
  createYoungInvite,
  inviteUsable,
} from '../src/young/invite'

const base = { id: 'inv1', workspaceId: 'ws1', supervisorName: 'Layla', now: 1_000 }

describe('young members invitations (COL-904)', () => {
  it('turns off access requests in the mode', () => {
    expect(accessRequestsAllowed(true)).toBe(false)
    expect(accessRequestsAllowed(false)).toBe(true)
  })

  it('lets only an owner create an invite', () => {
    const r = createYoungInvite({ ...base, actorRole: 'editor', approvedByOwner: true })
    expect(r).toEqual({ ok: false, reason: 'owner_only' })
  })

  it('needs the owner approval before an invite exists', () => {
    const r = createYoungInvite({ ...base, actorRole: 'owner', approvedByOwner: false })
    expect(r).toEqual({ ok: false, reason: 'approval_required' })
  })

  it('creates an invite that expires after 7 days', () => {
    expect(YOUNG_INVITE_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000)
    const r = createYoungInvite({ ...base, actorRole: 'owner', approvedByOwner: true })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.invite.expiresAt).toBe(1_000 + YOUNG_INVITE_TTL_MS)
    expect(r.invite.usedAt).toBeNull()
  })

  it('is usable before expiry and not after, or once used', () => {
    const r = createYoungInvite({ ...base, actorRole: 'owner', approvedByOwner: true })
    if (!r.ok) throw new Error('setup')
    expect(inviteUsable(r.invite, 1_000)).toBe(true)
    expect(inviteUsable(r.invite, r.invite.expiresAt)).toBe(false)
    expect(inviteUsable({ ...r.invite, usedAt: 5 }, 1_000)).toBe(false)
  })
})

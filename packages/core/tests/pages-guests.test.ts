import { describe, expect, it } from 'vitest'
import {
  GUEST_INVITE_TTL_MS,
  GUEST_REMOVAL_MS,
  convertGuestToMember,
  guestBadge,
  guestCanSee,
  guestLevelAllowed,
  guestLevels,
  guestSeesMemberList,
  inviteExpired,
  inviteGuest,
  removalDeadline,
  resendInvite,
} from '../src/pages/guests'
import type { ShareRow } from '../src/pages/share-levels'

const DAY = 86_400_000

describe('guests', () => {
  it('offers can edit only when the plan allows it and never full access', () => {
    expect(guestLevels({ planAllowsEdit: true })).toEqual(['view', 'comment', 'edit'])
    expect(guestLevels({ planAllowsEdit: false })).toEqual(['view', 'comment'])
    expect(guestLevelAllowed('full')).toBe(false)
    expect(guestLevelAllowed('edit')).toBe(true)
  })

  it('invites by email and refuses a missing address or a disallowed level', () => {
    const ok = inviteGuest({
      id: 'g1',
      email: 'guest@example.com',
      level: 'comment',
      planAllowsEdit: false,
      language: 'ar',
      at: 0,
    })
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.invite.expiresAt).toBe(GUEST_INVITE_TTL_MS)
    expect(ok.invite.language).toBe('ar')
    expect(
      inviteGuest({
        id: 'g2',
        email: 'not-an-email',
        level: 'view',
        planAllowsEdit: false,
        language: 'en',
        at: 0,
      }),
    ).toEqual({ ok: false, key: 'guest.email-required' })
    expect(
      inviteGuest({
        id: 'g3',
        email: 'guest@example.com',
        level: 'edit',
        planAllowsEdit: false,
        language: 'en',
        at: 0,
      }),
    ).toEqual({ ok: false, key: 'guest.level-not-allowed' })
  })

  it('expires an invite after 7 days and resets the expiry on a resend', () => {
    const invited = inviteGuest({
      id: 'g1',
      email: 'guest@example.com',
      level: 'view',
      planAllowsEdit: false,
      language: 'en',
      at: 0,
    })
    if (!invited.ok) throw new Error('expected an invite')
    expect(inviteExpired(invited.invite, GUEST_INVITE_TTL_MS + 1)).toBe(true)
    const resent = resendInvite(invited.invite, 10 * DAY)
    expect(resent.expiresAt).toBe(10 * DAY + GUEST_INVITE_TTL_MS)
    expect(inviteExpired(resent, 10 * DAY + 1)).toBe(false)
  })

  it('shows the badge count and keeps a guest to shared pages and their children', () => {
    expect(guestBadge(3)).toEqual({ key: 'guest.badge', params: { count: 3 } })
    expect(guestCanSee({ pageId: 'p1', sharedPageIds: ['p1'], childOfSharedPage: false })).toBe(
      true,
    )
    expect(guestCanSee({ pageId: 'p9', sharedPageIds: ['p1'], childOfSharedPage: true })).toBe(true)
    expect(guestCanSee({ pageId: 'p9', sharedPageIds: ['p1'], childOfSharedPage: false })).toBe(
      false,
    )
    expect(guestSeesMemberList()).toBe(false)
  })

  it('ends a removed guest session within 60 seconds', () => {
    expect(removalDeadline(1000)).toBe(1000 + GUEST_REMOVAL_MS)
  })

  it('keeps page access as direct rows when a guest becomes a member', () => {
    const rows: ShareRow[] = [
      {
        id: 'g1',
        kind: 'person',
        displayName: 'Guest',
        email: 'guest@example.com',
        level: 'view',
        source: { kind: 'inherited', from: { kind: 'space', id: 's1', title: 'Space' } },
        isOwner: false,
        isGuest: true,
      },
    ]
    const converted = convertGuestToMember({ rows, guestId: 'g1', level: 'comment' })
    expect(converted.rows[0]?.isGuest).toBe(false)
    expect(converted.rows[0]?.level).toBe('comment')
    expect(converted.rows[0]?.source.kind).toBe('direct')
    expect(converted.keptDirect).toBe(1)
  })
})

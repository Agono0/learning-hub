import { describe, expect, it } from 'vitest'
import { filterContentSafety } from '../src/online/index'
import {
  BUDDY_VIEW_KEYS,
  CHECK_RETENTION_MS,
  DEFAULT_SHARE,
  DORMANT_AFTER_MS,
  MAX_ACTIVE_PAIRINGS,
  PEER_CHECK_EXPIRES_MS,
  accept,
  buddyView,
  checkDeletable,
  checkExpired,
  end,
  invite,
  isDormant,
  mayNudge,
  replyToCheck,
  revive,
  sendPeerCheck,
  type Pairing,
  type PeerCheck,
} from '../src/buddies/pairing'

const pairing = (over: Partial<Pairing> = {}): Pairing => ({
  id: 'p1',
  courseId: 'c1',
  inviter: 'a',
  invitee: 'b',
  state: 'active',
  lastActiveAt: 0,
  ...over,
})

describe('pairing', () => {
  it('needs an accept from the invitee and pairs no one by adding', () => {
    const inv = invite([], { id: 'p1', courseId: 'c1', inviter: 'a', invitee: 'b', now: 0 })
    expect(inv.ok && inv.pairing.state).toBe('invited')
    if (!inv.ok) return
    expect(accept([inv.pairing], 'p1', 'a', 1)).toEqual({
      ok: false,
      error: { code: 'not_invitee' },
    })
    const ok = accept([inv.pairing], 'p1', 'b', 1)
    expect(ok.ok && ok.pairing.state).toBe('active')
    expect(accept([ok.ok ? ok.pairing : inv.pairing], 'p1', 'b', 2)).toEqual({
      ok: false,
      error: { code: 'not_invited' },
    })
  })
  it('refuses self, a repeat on the same course, and a fourth active pairing', () => {
    expect(invite([], { id: 'x', courseId: 'c', inviter: 'a', invitee: 'a', now: 0 })).toEqual({
      ok: false,
      error: { code: 'self' },
    })
    expect(
      invite([pairing()], { id: 'x', courseId: 'c1', inviter: 'b', invitee: 'a', now: 0 }),
    ).toEqual({
      ok: false,
      error: { code: 'already_paired' },
    })
    const three = ['x', 'y', 'z'].map((u, i) =>
      pairing({ id: `q${i}`, courseId: `c${i + 5}`, invitee: u }),
    )
    expect(invite(three, { id: 'n', courseId: 'c9', inviter: 'a', invitee: 'w', now: 0 })).toEqual({
      ok: false,
      error: { code: 'limit', max: MAX_ACTIVE_PAIRINGS, who: 'a' },
    })
  })
  it('ends in one action by either side and tells the other nothing about why', () => {
    expect(end(pairing(), 'b')).toMatchObject({ state: 'ended', endedBy: 'b' })
    expect(end(pairing(), 'stranger').state).toBe('active')
  })
  it('goes dormant after 30 days, stops nudging, and revives', () => {
    expect(isDormant(pairing(), DORMANT_AFTER_MS - 1)).toBe(false)
    expect(isDormant(pairing(), DORMANT_AFTER_MS)).toBe(true)
    expect(mayNudge(pairing(), DORMANT_AFTER_MS)).toBe(false)
    expect(mayNudge(revive(pairing(), DORMANT_AFTER_MS), DORMANT_AFTER_MS + 1)).toBe(true)
  })
})

describe('what a buddy sees', () => {
  const source = {
    courseName: 'Algebra',
    daysStudiedThisWeek: 4,
    itemsDoneThisWeek: 30,
    streak: 9,
    cardText: 'secret',
    notes: 'private',
    grade: 0.9,
  }
  it('projects only the four allowed fields', () => {
    const v = buddyView(source, DEFAULT_SHARE, pairing())
    expect(Object.keys(v!).sort()).toEqual([...BUDDY_VIEW_KEYS, 'someHidden'].sort())
    expect(JSON.stringify(v)).not.toContain('secret')
    expect(v!.someHidden).toBe(false)
  })
  it('hides a switched off figure and says only that some are hidden', () => {
    const v = buddyView(source, { ...DEFAULT_SHARE, streak: false }, pairing())
    expect(v).not.toHaveProperty('streak')
    expect(v!.someHidden).toBe(true)
  })
  it('shows nothing once the pairing ended', () => {
    expect(buddyView(source, DEFAULT_SHARE, pairing({ state: 'ended' }))).toBeNull()
  })
})

describe('peer check', () => {
  const ok = (text: string, existing: PeerCheck[] = [], now = 0) =>
    sendPeerCheck(pairing(), existing, { id: 'k', text }, filterContentSafety, now)
  it('sends one text with limits on length, open count and safety', () => {
    expect(ok('my answer').ok).toBe(true)
    expect(ok('')).toEqual({ ok: false, error: { code: 'empty' } })
    expect(ok('x'.repeat(2001))).toEqual({ ok: false, error: { code: 'too_long', max: 2000 } })
    const five = Array.from({ length: 5 }, (_, i): PeerCheck => ({
      id: `c${i}`,
      pairingId: 'p1',
      text: 't',
      createdAt: 0,
      verdict: null,
      comment: null,
      closedAt: null,
    }))
    expect(ok('again', five, 10)).toEqual({ ok: false, error: { code: 'open_limit', max: 5 } })
    expect(
      sendPeerCheck(pairing(), [], { id: 'k', text: 'bad' }, () => ({ isClean: false }), 0),
    ).toEqual({ ok: false, error: { code: 'unsafe' } })
    expect(
      sendPeerCheck(
        pairing({ state: 'ended' }),
        [],
        { id: 'k', text: 'x' },
        filterContentSafety,
        0,
      ),
    ).toEqual({
      ok: false,
      error: { code: 'not_active' },
    })
  })
  it('takes one fixed verdict and a comment, and expires after 7 days', () => {
    const r = ok('answer')
    if (!r.ok) throw new Error('x')
    expect(replyToCheck(r.check, { verdict: 'meh', comment: '' }, 1)).toEqual({
      ok: false,
      error: 'bad_verdict',
    })
    expect(replyToCheck(r.check, { verdict: 'unclear', comment: 'y'.repeat(1001) }, 1)).toEqual({
      ok: false,
      error: 'comment_too_long',
    })
    const done = replyToCheck(r.check, { verdict: 'looks_right', comment: 'fine' }, 5)
    expect(done.ok && done.check).toMatchObject({ verdict: 'looks_right', closedAt: 5 })
    expect(
      replyToCheck(r.check, { verdict: 'unclear', comment: '' }, PEER_CHECK_EXPIRES_MS),
    ).toEqual({
      ok: false,
      error: 'expired',
    })
    expect(checkExpired(r.check, PEER_CHECK_EXPIRES_MS)).toBe(true)
    if (done.ok) {
      expect(checkDeletable(done.check, 5 + CHECK_RETENTION_MS - 1)).toBe(false)
      expect(checkDeletable(done.check, 5 + CHECK_RETENTION_MS)).toBe(true)
    }
  })
})

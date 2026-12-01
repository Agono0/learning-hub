import { describe, expect, it } from 'vitest'
import { ROOM_CODE_ALPHABET } from '../src/online/index'
import {
  INVITE_ALPHABET,
  INVITE_CODE_LENGTH,
  MAX_ACTIVE_INVITES,
  MAX_STORED_INVITES,
  TOMBSTONE_MS,
  codeFromRandom,
  inviteListRows,
  inviteState,
  inviteSummaryLine,
  lookupInvite,
  normalizeInviteCode,
  pruneInvites,
  revokeAllInvites,
  revokeInvite,
  validateInviteRequest,
  type GroupInvite,
} from '../src/groups/invites'
import {
  OFFER_WINDOW_MS,
  admitOnLimitRaise,
  decideJoin,
  leaveWaitlist,
  offerFreedPlaces,
  positionOf,
  releaseExpiredOffers,
  type WaitEntry,
} from '../src/groups/waitlist'

const digest = (c: string) => `d:${c}`
const inv = (over: Partial<GroupInvite> = {}): GroupInvite => ({
  id: 'i1',
  groupId: 'g',
  codeDigest: digest('ABCDEFGH'),
  role: 'member',
  maxUses: 1,
  usedCount: 0,
  expiresAt: 1_000_000,
  createdBy: 'u',
  createdAt: 0,
  revokedAt: null,
  ...over,
})

describe('invite bounds', () => {
  it('refuses a lifetime under 60 seconds and over 7 days', () => {
    expect(validateInviteRequest({ lifetimeMs: 59_999 }, [], 0)?.code).toBe('lifetime_too_short')
    expect(validateInviteRequest({ lifetimeMs: 7 * 86_400_000 + 1 }, [], 0)?.code).toBe(
      'lifetime_too_long',
    )
    expect(validateInviteRequest({ lifetimeMs: 60_000 }, [], 0)).toBeNull()
  })
  it('defaults uses to 1 and refuses above 20 or below 1', () => {
    expect(validateInviteRequest({ lifetimeMs: 60_000, maxUses: 21 }, [], 0)).toEqual({
      code: 'bad_uses',
      min: 1,
      max: 20,
    })
    expect(validateInviteRequest({ lifetimeMs: 60_000, maxUses: 0 }, [], 0)?.code).toBe('bad_uses')
    expect(validateInviteRequest({ lifetimeMs: 60_000, maxUses: 20 }, [], 0)).toBeNull()
  })
  it('refuses a sixth active invite and names the bound and the list', () => {
    const five = Array.from({ length: 5 }, (_, i) => inv({ id: `i${i}` }))
    expect(validateInviteRequest({ lifetimeMs: 60_000 }, five, 10)).toEqual({
      code: 'too_many_active',
      max: MAX_ACTIVE_INVITES,
      activeIds: ['i0', 'i1', 'i2', 'i3', 'i4'],
    })
    // an expired or revoked one does not count toward the five
    five[0] = inv({ id: 'i0', revokedAt: 5 })
    expect(validateInviteRequest({ lifetimeMs: 60_000 }, five, 10)).toBeNull()
  })
  it('a 60 second invite fails at 61 seconds', () => {
    const i = inv({ createdAt: 0, expiresAt: 60_000 })
    expect(inviteState(i, 59_999)).toBe('active')
    expect(inviteState(i, 61_000)).toBe('expired')
  })
  it('treats a used up invite like an expired one', () => {
    expect(inviteState(inv({ maxUses: 2, usedCount: 2 }), 10)).toBe('used_up')
  })
  it('states remaining uses and expiry in one line', () => {
    expect(inviteSummaryLine(inv({ maxUses: 3, usedCount: 1, expiresAt: 0 }))).toBe(
      '2 of 3 uses left, expires 1970-01-01T00:00:00.000Z',
    )
  })
})

describe('code alphabet and lookup', () => {
  it('has no 0, 1, I, L or O and matches the room alphabet', () => {
    for (const bad of '01ILO') expect(INVITE_ALPHABET.includes(bad)).toBe(false)
    expect([...INVITE_ALPHABET].sort()).toEqual([...ROOM_CODE_ALPHABET].sort())
  })
  it('accepts every alphabet character and rejects each excluded one', () => {
    for (const ch of INVITE_ALPHABET) {
      expect(normalizeInviteCode(ch.repeat(INVITE_CODE_LENGTH))).toBe(ch.repeat(INVITE_CODE_LENGTH))
    }
    for (const bad of '01ILO')
      expect(normalizeInviteCode(bad.repeat(INVITE_CODE_LENGTH))).toBeNull()
  })
  it('trims and ignores case', () => {
    expect(normalizeInviteCode('  abcdefgh ')).toBe('ABCDEFGH')
    expect(normalizeInviteCode('abcdefg')).toBeNull()
  })
  it('builds a code from random numbers', () => {
    expect(codeFromRandom([0, 1, 2, 3, 4, 5, 6, 7])).toBe('ABCDEFGH')
    expect(() => codeFromRandom([1])).toThrow()
  })
  it('returns the same not found for wrong, expired, used up and revoked', () => {
    const invites = [
      inv({ id: 'ok' }),
      inv({ id: 'old', codeDigest: digest('EEEEEEEE'), expiresAt: 5 }),
      inv({ id: 'used', codeDigest: digest('FFFFFFFF'), usedCount: 1 }),
      inv({ id: 'rev', codeDigest: digest('GGGGGGGG'), revokedAt: 1 }),
    ]
    expect(lookupInvite('abcdefgh ', invites, digest, 10)).toMatchObject({ found: true })
    for (const code of ['ZZZZZZZZ', 'EEEEEEEE', 'FFFFFFFF', 'GGGGGGGG', 'bad']) {
      expect(lookupInvite(code, invites, digest, 10)).toEqual({ found: false })
    }
  })
})

describe('revoke, tombstones and the list', () => {
  it('keeps the row, never revives, and leaves others alone', () => {
    const five = Array.from({ length: 5 }, (_, i) =>
      inv({ id: `i${i}`, codeDigest: digest(`${i}`) }),
    )
    const revoked = revokeInvite(five[0]!, 'boss', 100)
    expect(revoked).toMatchObject({ revokedAt: 100, revokedBy: 'boss' })
    expect(revokeInvite(revoked, 'other', 200).revokedAt).toBe(100)
    expect(five.slice(1).every((i) => inviteState(i, 10) === 'active')).toBe(true)
  })
  it('revokes every invite for a group delete', () => {
    const all = revokeAllInvites([inv({ id: 'a' }), inv({ id: 'b' })], 'boss', 9)
    expect(all.every((i) => i.revokedAt === 9)).toBe(true)
  })
  it('lists a tombstone for 7 days and then drops it', () => {
    const r = inv({ revokedAt: 1000 })
    expect(inviteListRows([r], 1000 + TOMBSTONE_MS - 1)).toHaveLength(1)
    expect(inviteListRows([r], 1000 + TOMBSTONE_MS)).toHaveLength(0)
  })
  it('shows last use to the minute and no code or user', () => {
    const [row] = inviteListRows([inv({ lastUsedAt: 125_000 })], 10)
    expect(row!.lastUsedMinute).toBe(120_000)
    expect(Object.keys(row!)).not.toContain('codeDigest')
  })
  it('caps stored invites at 1000 and drops the oldest tombstone first', () => {
    const now = 10
    const tombs = Array.from({ length: MAX_STORED_INVITES }, (_, i) =>
      inv({ id: `t${i}`, createdAt: i, revokedAt: 5 }),
    )
    const active = inv({ id: 'live', createdAt: 5000 })
    const kept = pruneInvites([...tombs, active], now)
    expect(kept).toHaveLength(MAX_STORED_INVITES)
    expect(kept.some((i) => i.id === 'live')).toBe(true)
    expect(kept.some((i) => i.id === 't0')).toBe(false)
  })
})

describe('waiting list', () => {
  const w = (userId: string, joinedAt: number, offeredAt: number | null = null): WaitEntry => ({
    userId,
    joinedAt,
    offeredAt,
  })
  it('joins when there is no limit or room, and returns a position rather than an error when full', () => {
    expect(decideJoin(null, 500, [], 'u')).toEqual({ result: 'joined' })
    expect(decideJoin(3, 2, [], 'u')).toEqual({ result: 'joined' })
    expect(decideJoin(3, 3, [], 'u')).toEqual({ result: 'waiting', position: 0 })
    expect(decideJoin(3, 3, [w('a', 1)], 'u')).toEqual({ result: 'waiting', position: 1 })
    expect(decideJoin(3, 3, [w('a', 1), w('u', 2)], 'u')).toEqual({
      result: 'already_waiting',
      position: 1,
    })
  })
  it('does not let a newcomer skip a queue when a place is free', () => {
    expect(decideJoin(3, 2, [w('a', 1)], 'u')).toEqual({ result: 'waiting', position: 1 })
  })
  it('offers a freed place to the first person once', () => {
    const q = [w('a', 1), w('b', 2)]
    const first = offerFreedPlaces(3, 2, q, 100)
    expect(first.offered).toEqual(['a'])
    expect(offerFreedPlaces(3, 2, first.waitlist, 200).offered).toEqual([])
  })
  it('releases an offer after 48 hours', () => {
    const q = [w('a', 1, 0), w('b', 2)]
    expect(releaseExpiredOffers(q, OFFER_WINDOW_MS - 1).released).toEqual([])
    const r = releaseExpiredOffers(q, OFFER_WINDOW_MS)
    expect(r.released).toEqual(['a'])
    expect(positionOf(r.waitlist, 'b')).toBe(0)
  })
  it('lets a person leave, and admits in order when the limit is raised', () => {
    const q = [w('a', 1), w('b', 2), w('c', 3)]
    expect(leaveWaitlist(q, 'b').map((x) => x.userId)).toEqual(['a', 'c'])
    const r = admitOnLimitRaise(5, 3, q)
    expect(r.admitted).toEqual(['a', 'b'])
    expect(r.waitlist.map((x) => x.userId)).toEqual(['c'])
    expect(admitOnLimitRaise(null, 3, q).admitted).toEqual(['a', 'b', 'c'])
  })
})

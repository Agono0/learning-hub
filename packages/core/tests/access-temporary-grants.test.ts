/**
 * Temporary grants (spec 09 COL-1170 to COL-1175): the end time and its bounds, the expiry notices,
 * extending and ending, the caps, and the clock rule.
 */
import { describe, expect, it } from 'vitest'
import {
  GRANT_MAX_MS,
  GRANT_MIN_MS,
  GRANT_PRESETS,
  clampGrantEnd,
  grantEndFor,
  grantState,
  isGrantActive,
  levelAtMost,
} from '../src/access/temporary'
import { dueNotices, expiryNotices } from '../src/access/expiry-notice'
import { extendRefusal, extendGrant, extendedEnd, endGrant } from '../src/access/extend'
import { checkGrantLimits } from '../src/access/grant-limits'
import { grantAccess, rejectEditsAfterExpiry } from '../src/access/grant-sync'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const now = new Date(2026, 5, 1, 12, 0, 0, 0).getTime()

describe('grant end time', () => {
  it('clamps a custom end to fifteen minutes at the shortest and ninety days at the longest', () => {
    expect(clampGrantEnd(now + 60_000, now)).toBe(now + GRANT_MIN_MS)
    expect(clampGrantEnd(now + 200 * DAY, now)).toBe(now + GRANT_MAX_MS)
    expect(clampGrantEnd(now + 2 * HOUR, now)).toBe(now + 2 * HOUR)
  })

  it('turns every preset into an end inside the bounds', () => {
    for (const preset of GRANT_PRESETS) {
      const end = grantEndFor(preset, now)
      expect(end).toBeGreaterThanOrEqual(now + GRANT_MIN_MS)
      expect(end).toBeLessThanOrEqual(now + GRANT_MAX_MS)
    }
  })

  it('separates active, expired and permanent', () => {
    expect(grantState({ expiresAtMs: null }, now)).toBe('permanent')
    expect(grantState({ expiresAtMs: now + HOUR }, now)).toBe('active')
    expect(grantState({ expiresAtMs: now }, now)).toBe('expired')
    expect(isGrantActive({ expiresAtMs: now - 1 }, now)).toBe(false)
    expect(isGrantActive({ expiresAtMs: null }, now)).toBe(true)
  })
})

describe('expiry notices', () => {
  it('warns a day and an hour ahead for a grant over a day', () => {
    const notices = expiryNotices({ expiresAtMs: now + 3 * DAY }, now, { extendById: 'owner' })
    expect(notices.map((notice) => notice.leadMs)).toEqual([DAY, HOUR])
    expect(notices.every((notice) => notice.extendById === 'owner')).toBe(true)
  })

  it('warns ten minutes ahead for a short grant, and nothing once it has lapsed', () => {
    const short = expiryNotices({ expiresAtMs: now + 2 * HOUR }, now, { extendById: 'owner' })
    expect(short).toHaveLength(1)
    expect(short[0].leadMs).toBe(10 * 60 * 1000)
    expect(expiryNotices({ expiresAtMs: now - 1 }, now, { extendById: 'owner' })).toEqual([])
    expect(expiryNotices({ expiresAtMs: null }, now, { extendById: 'owner' })).toEqual([])
  })

  it('sends a notice once and never twice', () => {
    const notices = expiryNotices({ expiresAtMs: now + HOUR + 60_000 }, now, {
      extendById: 'owner',
    })
    const atTenMinutes = now + 52 * 60 * 1000
    expect(dueNotices(notices, atTenMinutes)).toHaveLength(1)
    expect(dueNotices(notices, atTenMinutes, [10 * 60 * 1000])).toEqual([])
  })
})

describe('extend and end', () => {
  it('refuses a member extending their own grant', () => {
    expect(
      extendRefusal({
        actorId: 'nour',
        principalId: 'nour',
        actorIsOwner: true,
        nowMs: now,
        expiresAtMs: now + HOUR,
      }),
    ).toBe('grant.self')
  })

  it('refuses a non owner and a grant that already ended', () => {
    expect(
      extendRefusal({
        actorId: 'local',
        principalId: 'nour',
        actorIsOwner: false,
        nowMs: now,
        expiresAtMs: now + HOUR,
      }),
    ).toBe('grant.not-owner')
    expect(
      extendRefusal({
        actorId: 'local',
        principalId: 'nour',
        actorIsOwner: true,
        nowMs: now,
        expiresAtMs: now - 1,
      }),
    ).toBe('grant.ended')
  })

  it('never shortens an extension and never passes ninety days from now', () => {
    expect(
      extendedEnd({ currentEndMs: now + 10 * DAY, requestedEndMs: now + DAY, nowMs: now }),
    ).toBe(now + 10 * DAY)
    expect(extendedEnd({ currentEndMs: null, requestedEndMs: now + 400 * DAY, nowMs: now })).toBe(
      now + GRANT_MAX_MS,
    )
  })

  it('keeps the old and the new end on both kinds of change', () => {
    const extended = extendGrant({
      principalId: 'nour',
      actorId: 'local',
      oldEndMs: now + DAY,
      requestedEndMs: now + 2 * DAY,
      nowMs: now,
    })
    expect(extended).toMatchObject({
      kind: 'extended',
      oldEndMs: now + DAY,
      newEndMs: now + 2 * DAY,
    })
    const ended = endGrant({
      principalId: 'nour',
      actorId: 'local',
      oldEndMs: now + DAY,
      nowMs: now,
    })
    expect(ended).toMatchObject({ kind: 'ended', newEndMs: now })
  })
})

describe('grant limits', () => {
  const base = {
    activeOnPage: 0,
    activeForMemberInWorkspace: 0,
    level: 'edit' as const,
    granteeYoung: false,
    actorTeacher: true,
    actorYoung: false,
  }

  it('caps a page at fifty and a member at a hundred', () => {
    expect(checkGrantLimits({ ...base, activeOnPage: 50 })).toEqual({
      ok: false,
      code: 'grant_limit',
    })
    expect(checkGrantLimits({ ...base, activeForMemberInWorkspace: 100 })).toEqual({
      ok: false,
      code: 'grant_limit',
    })
    expect(checkGrantLimits(base)).toEqual({ ok: true })
  })

  it('caps a young member at comment and needs a teacher to grant', () => {
    expect(checkGrantLimits({ ...base, granteeYoung: true, actorTeacher: false })).toEqual({
      ok: false,
      code: 'grant_young_actor',
    })
    expect(checkGrantLimits({ ...base, granteeYoung: true, level: 'full' })).toEqual({
      ok: false,
      code: 'grant_young_role',
    })
    expect(checkGrantLimits({ ...base, granteeYoung: true, level: 'comment' })).toEqual({
      ok: true,
    })
    expect(levelAtMost('comment', 'comment')).toBe(true)
    expect(levelAtMost('edit', 'comment')).toBe(false)
  })
})

describe('the server clock decides', () => {
  it('refuses a grant whose end has passed, whatever the device thinks', () => {
    expect(grantAccess({ expiresAtMs: now - 1, serverNowMs: now, deviceNowMs: now - DAY })).toEqual(
      {
        active: false,
        code: 'grant_expired',
      },
    )
    expect(
      grantAccess({ expiresAtMs: now + HOUR, serverNowMs: now, deviceNowMs: now + DAY }),
    ).toEqual({ active: true, code: null })
  })

  it('flags the edits a device made after the grant lapsed instead of dropping them', () => {
    const rejected = rejectEditsAfterExpiry(
      [
        { id: 'a', pageId: 'p', atMs: now - HOUR },
        { id: 'b', pageId: 'p', atMs: now + HOUR },
      ],
      now,
    )
    expect(rejected.map((edit) => edit.id)).toEqual(['b'])
    expect(rejected[0].reason).toBe('grant_expired')
    expect(rejectEditsAfterExpiry([{ id: 'a', pageId: 'p', atMs: now }], null)).toEqual([])
  })
})

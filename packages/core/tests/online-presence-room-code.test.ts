/** Presence and room codes (SOC-801, SOC-803). */
import { describe, expect, it } from 'vitest'
import {
  ATTEMPT_LIMIT,
  CODE_REUSE_MS,
  attemptRefusal,
  codeReusable,
  generateCode,
  isValidCode,
  normalizeCode,
  wrongCodeMessage,
} from '../src/online/room-code'
import {
  PRESENCE_LIST_CAP,
  PRESENCE_TTL_MS,
  duelStateOnDisconnect,
  isPresent,
  presenceAllowedIn,
  storesPresenceHistory,
  visiblePresence,
  type PresenceEntry,
} from '../src/online/presence'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const person = (alias: string, over: Partial<PresenceEntry> = {}): PresenceEntry => ({
  alias,
  lastSeenAt: NOW - 1_000,
  ...over,
})

describe('room codes', () => {
  it('generates six characters and never a confusable one', () => {
    for (let i = 0; i < 500; i++) {
      const code = generateCode()
      expect(code).toHaveLength(6)
      expect(code).not.toMatch(/[01ILO]/)
      expect(isValidCode(code)).toBe(true)
    }
  })

  it('accepts a code typed in lower case, with spaces or hyphens', () => {
    expect(normalizeCode('ab c-2d3')).toBe('ABC2D3')
    expect(isValidCode('ab c-2d3')).toBe(true)
    expect(isValidCode('ABC2D')).toBe(false)
    expect(isValidCode('ABC01O')).toBe(false)
  })

  it('keeps a released code out of use for 24 hours', () => {
    expect(CODE_REUSE_MS).toBe(24 * 3_600_000)
    expect(codeReusable(null, NOW)).toBe(true)
    expect(codeReusable(NOW - 1_000, NOW)).toBe(false)
    expect(codeReusable(NOW - CODE_REUSE_MS, NOW)).toBe(true)
  })

  it('waits after five wrong attempts and says nothing about a room that once existed', () => {
    expect(ATTEMPT_LIMIT).toBe(5)
    expect(attemptRefusal(4).ok).toBe(true)
    expect(attemptRefusal(5)).toEqual({
      ok: false,
      error: { code: 'too_many_attempts', waitMs: 60_000 },
    })
    expect(wrongCodeMessage()).toEqual({ code: 'not_found', detail: 'room not found' })
  })
})

describe('presence', () => {
  it('drops a participant within 60 seconds of the connection closing', () => {
    expect(PRESENCE_TTL_MS).toBe(60_000)
    expect(isPresent(person('ann'), NOW)).toBe(true)
    expect(isPresent(person('ann', { lastSeenAt: NOW - 60_001 }), NOW)).toBe(false)
  })

  it('leaves a hidden person out of the list while they still see others', () => {
    const entries = [person('ann', { hidden: true }), person('sam')]
    expect(visiblePresence(entries, 'sam', NOW).listed.map((e) => e.alias)).toEqual(['sam'])
    expect(visiblePresence(entries, 'ann', NOW).listed.map((e) => e.alias)).toEqual(['ann', 'sam'])
  })

  it('caps the list at 50 and counts the rest', () => {
    const entries = Array.from({ length: PRESENCE_LIST_CAP + 7 }, (_, i) => person(`p${i}`))
    const view = visiblePresence(entries, 'sam', NOW)
    expect(view.listed).toHaveLength(PRESENCE_LIST_CAP)
    expect(view.rest).toBe(7)
    expect(view.count).toBe(PRESENCE_LIST_CAP + 7)
  })

  it('shows a dropped duel player as away rather than removing them', () => {
    expect(duelStateOnDisconnect(person('ann'), NOW)).toBe('present')
    expect(duelStateOnDisconnect(person('ann', { lastSeenAt: NOW - 90_000 }), NOW)).toBe('away')
  })

  it('never appears in a league or a report and keeps no history', () => {
    expect(presenceAllowedIn('room')).toBe(true)
    expect(presenceAllowedIn('league')).toBe(false)
    expect(presenceAllowedIn('report')).toBe(false)
    expect(storesPresenceHistory()).toBe(false)
  })
})

/** A leader leaving or closing a group (SOC-1805). */
import { describe, expect, it } from 'vitest'
import {
  CLOSED_HISTORY_DAYS,
  canPost,
  checkClose,
  checkLeave,
  closeConfirmation,
  closureNotice,
  handOverCandidates,
  historyReadable,
  inLeaderboard,
  leavingKeepsMessages,
  type MemberRef,
} from '../src/guilds/leaving'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const members: MemberRef[] = [
  { alias: 'lea', role: 'leader' },
  { alias: 'off', role: 'officer' },
  { alias: 'mem', role: 'member' },
]

describe('handing over', () => {
  it('offers an officer before a member and never the leader themselves', () => {
    expect(handOverCandidates(members, 'lea')).toEqual(['off', 'mem'])
  })

  it('accepts a successor in the same flow', () => {
    expect(
      checkLeave({ actorRole: 'leader', candidates: ['off', 'mem'], successor: 'off' }).ok,
    ).toBe(true)
    expect(checkLeave({ actorRole: 'leader', candidates: ['off'], successor: 'ghost' })).toEqual({
      ok: false,
      error: { code: 'no_successor' },
    })
  })

  it('refuses leaving with nobody to hand to and no close chosen', () => {
    expect(checkLeave({ actorRole: 'leader', candidates: [] })).toEqual({
      ok: false,
      error: { code: 'leaderless' },
    })
    expect(checkLeave({ actorRole: 'officer', candidates: ['mem'], successor: 'mem' })).toEqual({
      ok: false,
      error: { code: 'not_leader' },
    })
  })
})

describe('closing', () => {
  it('needs a confirmation that names what happens to members', () => {
    expect(checkClose({ confirmed: false })).toEqual({
      ok: false,
      error: { code: 'confirm_required' },
    })
    expect(checkClose({ confirmed: true }).ok).toBe(true)
    expect(closeConfirmation(3)).toContain('3 members')
    expect(closeConfirmation(3)).toContain('30 days')
  })

  it('stops messages, keeps history for 30 days, then lets it go', () => {
    expect(CLOSED_HISTORY_DAYS).toBe(30)
    expect(canPost(null)).toBe(true)
    expect(canPost(NOW)).toBe(false)
    expect(historyReadable(NOW, NOW + 29 * 24 * 3_600_000)).toBe(true)
    expect(historyReadable(NOW, NOW + 31 * 24 * 3_600_000)).toBe(false)
  })

  it('leaves the leaderboard and tells members once with the date', () => {
    expect(inLeaderboard(null)).toBe(true)
    expect(inLeaderboard(NOW)).toBe(false)
    const notice = closureNotice('Study Club', NOW)
    expect(notice).toContain('Study Club')
    expect(notice).toContain('2026-12-01')
    expect(leavingKeepsMessages()).toBe(true)
  })
})

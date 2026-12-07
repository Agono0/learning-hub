import { describe, expect, it } from 'vitest'
import {
  CLOSED_READABLE_MS,
  GROUP_ACTIONS,
  GROUP_ROLES,
  NEVER_GRANTED,
  allowedActions,
  can,
  closeGroup,
  closeNotice,
  closedDeletable,
  closedReadable,
  demote,
  leaderLeave,
  mayPost,
  mute,
  normalizeRole,
  promote,
  roleGrants,
  type RoleMember,
} from '../src/groups/roles'

const ms: RoleMember[] = [
  { alias: 'lea', role: 'leader' },
  { alias: 'off', role: 'officer' },
  { alias: 'mem', role: 'member' },
]

describe('role table', () => {
  it('matches the listed allowed set for each role and action', () => {
    expect([...allowedActions('member')].sort()).toEqual(['invite', 'leave', 'post'])
    expect([...allowedActions('officer')].sort()).toEqual([
      'invite',
      'leave',
      'mute_member',
      'post',
      'remove_message',
    ])
    for (const a of GROUP_ACTIONS) expect(can('leader', a)).toBe(true)
    expect(can('officer', 'promote')).toBe(false)
    expect(GROUP_ROLES).toHaveLength(3)
  })
  it('treats a missing or unknown role as member', () => {
    expect(normalizeRole(null)).toBe('member')
    expect(normalizeRole('admin')).toBe('member')
  })
  it('never grants private reads or xp edits to any role', () => {
    for (const r of GROUP_ROLES) for (const c of NEVER_GRANTED) expect(roleGrants(r, c)).toBe(false)
  })
})

describe('promote and demote', () => {
  it('announces a promotion once and tells the person', () => {
    const r = promote(ms, 'lea', 'mem', 'officer', 'Club')
    expect(r.ok && r.change.announce).toBe('mem is now officer.')
    expect(r.ok && r.change.members.find((m) => m.alias === 'mem')!.role).toBe('officer')
  })
  it('refuses a non leader without naming the target role', () => {
    expect(promote(ms, 'off', 'mem', 'officer', 'Club')).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    })
    expect(demote(ms, 'mem', 'off', 'Club')).toEqual({ ok: false, error: { code: 'forbidden' } })
  })
  it('refuses demoting the only leader and names the fix', () => {
    expect(demote(ms, 'lea', 'lea', 'Club')).toEqual({
      ok: false,
      error: { code: 'last_leader', fix: 'promote_someone_first' },
    })
  })
  it('does not announce a demotion and keeps membership', () => {
    const r = demote(ms, 'lea', 'off', 'Club')
    expect(r.ok && r.change.announce).toBeNull()
    expect(r.ok && r.change.members.find((m) => m.alias === 'off')!.role).toBe('member')
  })
})

describe('mute', () => {
  it('refuses posting at 59 minutes and allows at 61', () => {
    const r = mute(ms, 'off', 'mem', '1h', 0, null)
    if (!r.ok) throw new Error('x')
    expect(mayPost([r.mute], 'mem', 59 * 60_000)).toBe(false)
    expect(mayPost([r.mute], 'mem', 61 * 60_000)).toBe(true)
    expect(r.log).toMatchObject({ actor: 'off', action: 'mute', period: '1h' })
  })
  it('refuses a period named after a prototype member instead of reading it', () => {
    // `'constructor' in MUTE_PERIODS_MS` is true, so the name passed the period check and the mute
    // duration became a function rather than a number.
    for (const period of ['constructor', 'toString', 'hasOwnProperty', '__proto__']) {
      expect(() => mute(ms, 'off', 'mem', period, 0, null)).not.toThrow()
      expect(mute(ms, 'off', 'mem', period, 0, null)).toEqual({
        ok: false,
        error: { code: 'bad_period' },
      })
    }
  })

  it('has no permanent period, and ends with the group', () => {
    expect(mute(ms, 'off', 'mem', 'forever', 0, null)).toEqual({
      ok: false,
      error: { code: 'bad_period' },
    })
    const r = mute(ms, 'off', 'mem', '7d', 0, 1000)
    expect(r.ok && r.mute.endsAt).toBe(1000)
  })
  it('limits who may be muted by whom', () => {
    expect(mute(ms, 'mem', 'off', '1h', 0, null).ok).toBe(false)
    expect(mute(ms, 'off', 'lea', '1h', 0, null).ok).toBe(false)
  })
})

describe('leader leaving', () => {
  it('hands over to an officer, or is refused when leaderless', () => {
    const h = leaderLeave(ms, 'lea', 'off')
    expect(h.kind).toBe('handover')
    expect(leaderLeave(ms, 'lea', null)).toEqual({
      kind: 'refused',
      reason: 'leaderless',
      options: ['close', 'stay'],
    })
    expect(leaderLeave([...ms, { alias: 'co', role: 'leader' }], 'lea', null).kind).toBe('left')
  })
  it('closes: no posting, readable for 30 days, told once with a date', () => {
    const g = closeGroup(0)
    expect(closedReadable(g, CLOSED_READABLE_MS - 1)).toBe(true)
    expect(closedDeletable(g, CLOSED_READABLE_MS)).toBe(true)
    expect(closeNotice(g, 'Club')).toContain('1970-01-31')
  })
})

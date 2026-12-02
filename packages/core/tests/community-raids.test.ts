/** Party raids: the stated limit, the freed place, the end, and a state refused on read (SOC-1404). */
import { describe, expect, it } from 'vitest'
import {
  PARTY_RAID_MEMBER_LIMIT,
  endRaid,
  isRaidOver,
  joinRaid,
  leaderAction,
  leaveRaid,
  raidJoinRules,
  raidTargetPercent,
  raidTotal,
  readPartyRaid,
  type PartyRaidRecord,
} from '@learning-hub/core/community'

const base = (over: Partial<PartyRaidRecord> = {}): PartyRaidRecord => ({
  eventId: 'ev_1',
  target: 1000,
  endsAt: '2026-12-02T20:00:00.000Z',
  state: {
    id: 'raid_1',
    bossKey: 'boss',
    bossName: 'The Syllabus',
    bossHp: 1000,
    bossMaxHp: 1000,
    partyHp: 100,
    partyMaxHp: 100,
    status: 'fighting',
    members: [],
    combatLog: [],
  },
  ...over,
})

const withMembers = (count: number) =>
  base({
    state: {
      ...base().state,
      members: Array.from({ length: count }, (_, i) => ({
        id: `m${i}`,
        alias: `Member ${i}`,
        damageDealt: 10,
        isAlive: true,
      })),
    },
  })

describe('the member limit', () => {
  it('is one constant, and the rules state it before anyone joins', () => {
    const rules = raidJoinRules(withMembers(0))
    expect(rules.limit).toBe(PARTY_RAID_MEMBER_LIMIT)
    expect(rules.placesLeft).toBe(PARTY_RAID_MEMBER_LIMIT)
    expect(rules.open).toBe(true)
  })

  it('refuses a join beyond the limit and names the limit', () => {
    const full = withMembers(PARTY_RAID_MEMBER_LIMIT)
    const result = joinRaid(full, { id: 'late', alias: 'Late' })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected refusal')
    expect(result.error).toEqual({ code: 'raid_full', limit: PARTY_RAID_MEMBER_LIMIT })
    expect(raidJoinRules(full).open).toBe(false)
    expect(raidJoinRules(full).placesLeft).toBe(0)
  })

  it('refuses a member who is already in, rather than counting them twice', () => {
    const result = joinRaid(withMembers(1), { id: 'm0', alias: 'Member 0' })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected refusal')
    expect(result.error).toEqual({ code: 'already_joined' })
  })

  it('frees the place when a member leaves, and the next join takes it', () => {
    const full = withMembers(PARTY_RAID_MEMBER_LIMIT)
    const left = leaveRaid(full, 'm0')
    if (!left.ok) throw new Error('expected leave to work')
    expect(left.record.state.members).toHaveLength(PARTY_RAID_MEMBER_LIMIT - 1)
    const joined = joinRaid(left.record, { id: 'next', alias: 'Next' })
    expect(joined.ok).toBe(true)
    if (!joined.ok) return
    expect(joined.record.state.members.at(-1)?.id).toBe('next')
    expect(joined.record.state.members).toHaveLength(PARTY_RAID_MEMBER_LIMIT)
  })

  it('refuses to remove a member who is not in the raid', () => {
    const result = leaveRaid(withMembers(1), 'stranger')
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected refusal')
    expect(result.error).toEqual({ code: 'not_joined' })
  })
})

describe('the leader', () => {
  it('may start and end, and nothing else', () => {
    expect(leaderAction('start').ok).toBe(true)
    expect(leaderAction('end').ok).toBe(true)
    for (const action of ['remove', 'kick', 'promote', 'mute']) {
      const result = leaderAction(action)
      expect(result.ok).toBe(false)
      if (result.ok) throw new Error('expected refusal')
      expect(result.error).toEqual({ code: 'not_leader_action' })
    }
  })
})

describe('the end', () => {
  it('states an unmet target plainly and penalises nobody', () => {
    const ended = endRaid(withMembers(2), '2026-12-02T20:00:00.000Z')
    expect(ended.state.status).toBe('defeat')
    expect(raidTotal(ended.state)).toBe(20)
    // No member carries anything but their own damage: no penalty field exists to carry a mark.
    expect(Object.keys(ended.state.members[0]!).sort()).toEqual(
      ['alias', 'damageDealt', 'id', 'isAlive'].sort(),
    )
  })

  it('reaches victory when the group total meets the target', () => {
    const met = base({ target: 20, state: { ...withMembers(2).state } })
    expect(endRaid(met, '2026-12-02T20:00:00.000Z').state.status).toBe('victory')
  })

  it('ends on time even when the target was not met', () => {
    const record = withMembers(1)
    expect(isRaidOver(record, '2026-12-02T19:59:59.000Z')).toBe(false)
    expect(isRaidOver(record, '2026-12-02T20:00:00.000Z')).toBe(true)
  })

  it('refuses a join once the raid has ended', () => {
    const ended = endRaid(withMembers(1), '2026-12-02T20:00:00.000Z')
    const result = joinRaid(ended, { id: 'late', alias: 'Late' })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected refusal')
    expect(result.error).toMatchObject({ code: 'raid_ended' })
  })
})

describe('the stored state', () => {
  it('is refused on read when it fails validation, not repaired', () => {
    const result = readPartyRaid({ ...base(), target: -5 })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected refusal')
    expect(result.error.code).toBe('invalid_state')
    if (result.error.code !== 'invalid_state') return
    expect(result.error.detail).toContain('target')
  })

  it('reads a valid state back unchanged', () => {
    const result = readPartyRaid(base())
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.record.target).toBe(1000)
  })
})

describe('the target bar', () => {
  it('reports the group total against the target, never a ranking', () => {
    const record = withMembers(4)
    expect(raidTotal(record.state)).toBe(40)
    expect(raidTargetPercent(record)).toBe(4)
    expect(raidJoinRules(record).remaining).toBe(960)
  })
})

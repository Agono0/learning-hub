/** An event's result: a group figure, no ranking, and the guild's own numbers (SOC-1406). */
import { describe, expect, it } from 'vitest'
import {
  buildEventResult,
  nextMilestone,
  ownContribution,
  ranksMembers,
} from '@learning-hub/core/community'
import { GUILD_LEVEL_MILESTONES } from '@learning-hub/core/guilds/index'

const result = (over: Partial<Parameters<typeof buildEventResult>[0]> = {}) =>
  buildEventResult({
    eventId: 'ev_1',
    total: 1200,
    goal: 1000,
    membersJoined: 6,
    guildXpBefore: 900,
    guildXpGained: 600,
    ...over,
  })

describe('the four figures', () => {
  it('states the total, the goal, whether it was met and how many joined', () => {
    const r = result()
    expect(r.total).toBe(1200)
    expect(r.goal).toBe(1000)
    expect(r.met).toBe(true)
    expect(r.membersJoined).toBe(6)
  })

  it('says when a goal was not met rather than hiding it', () => {
    expect(result({ total: 400 }).met).toBe(false)
  })
})

describe('no ranking of people', () => {
  it('carries no ordered member list', () => {
    const payload = result()
    expect(JSON.stringify(payload)).not.toMatch(/memberId|alias|rank|position/)
    expect(ranksMembers(payload)).toBe(false)
  })

  it('would notice a payload that ranked people, so the rule can be asserted', () => {
    expect(ranksMembers({ rows: [{ memberId: 'm1', amount: 10 }] })).toBe(true)
    expect(ranksMembers({ total: 10, goal: 5, met: true })).toBe(false)
  })
})

describe('a member reads only their own contribution', () => {
  const contributions = [
    { memberId: 'm1', amount: 400 },
    { memberId: 'm2', amount: 300 },
  ]

  it('returns one number for the member who asks', () => {
    expect(ownContribution(contributions, 'm1')).toBe(400)
  })

  it('returns nothing for someone who did not take part', () => {
    expect(ownContribution(contributions, 'stranger')).toBeNull()
  })
})

describe('the guild milestone and bonus', () => {
  it('reads the thresholds and percentages from the guilds module', () => {
    const r = result({ guildXpBefore: 900, guildXpGained: 600 })
    // 1500 crosses 1000: Study Circle, 2 per cent.
    const expected = GUILD_LEVEL_MILESTONES.find((m) => m.xpRequired === 1000)!
    expect(r.milestone?.xpRequired).toBe(expected.xpRequired)
    expect(r.milestone?.title).toBe(expected.title)
    expect(r.bonusPercent).toBe(expected.xpBonusPercent)
    expect(r.reachedNewMilestone).toBe(true)
  })

  it('applies the bonus to the guild score and nowhere else', () => {
    expect(result().bonusScope).toBe('guild_score')
  })

  it('adds no bonus when the goal was not met', () => {
    const r = result({ total: 10, guildXpBefore: 900, guildXpGained: 5000 })
    expect(r.met).toBe(false)
    expect(r.bonusPercent).toBe(0)
    expect(r.reachedNewMilestone).toBe(false)
  })

  it('names the next milestone the group has not reached', () => {
    expect(nextMilestone(900)?.xpRequired).toBe(1000)
    expect(nextMilestone(31000)).toBeNull()
  })
})

describe('an event nobody joined', () => {
  it('says so instead of presenting a zero as a failure', () => {
    const r = result({ total: 0, membersJoined: 0 })
    expect(r.nobodyJoined).toBe(true)
    expect(r.met).toBe(false)
    expect(r.total).toBe(0)
  })
})

/**
 * How an event ends (spec 21 SOC-1406): a group result and a recognition for the group, and no member
 * placed above another. Pure rules, no I/O, no clock.
 *
 * The result has no per-member list by construction, not by a filter that could be dropped: the type
 * has nowhere to put one, and a test asserts the payload carries no ordered members. A member can read
 * their own contribution through `ownContribution`, which takes the member id and returns one number.
 *
 * The milestone and the bonus are read from `guilds/index.ts` - the same thresholds and percentages the
 * guild score already uses - so this cannot drift into a second set of numbers. The bonus lands on the
 * guild's own score and never on a grade, a certificate or course access, and the result says so in a
 * field the caller must read rather than in a comment.
 */
import { GUILD_LEVEL_MILESTONES, calculateGuildLevel } from '../guilds/index'

/** What the bonus may touch. There is no other value: a grade is not in this list and cannot be added here. */
export type BonusScope = 'guild_score'

export interface EventResult {
  eventId: string
  /** The group total. */
  total: number
  goal: number
  met: boolean
  /** How many members joined. A count, never a list. */
  membersJoined: number
  /** True when nobody joined, so the caller says so instead of showing a zero as a failure. */
  nobodyJoined: boolean
  /** The guild milestone the group reaches with this result, when the goal was met. */
  milestone: { level: number; title: string; xpRequired: number } | null
  bonusPercent: number
  bonusScope: BonusScope
  /** True when this result moved the group to a new milestone, so the page can say which. */
  reachedNewMilestone: boolean
}

export interface EventResultInput {
  eventId: string
  total: number
  goal: number
  membersJoined: number
  /** The guild's pooled XP before this event. */
  guildXpBefore: number
  /** The XP this event adds to the guild. */
  guildXpGained: number
}

const milestoneOf = (xp: number) => {
  const m = calculateGuildLevel(xp)
  return { level: m.level, title: m.title, xpRequired: m.xpRequired }
}

/**
 * Builds the result. A goal that nobody joined is reported as nobody joining, and the bonus stays at
 * the level the guild already had rather than being invented from an empty event.
 */
export function buildEventResult(input: EventResultInput): EventResult {
  const nobodyJoined = input.membersJoined <= 0
  const met = !nobodyJoined && input.goal > 0 && input.total >= input.goal
  const before = calculateGuildLevel(input.guildXpBefore)
  const after = calculateGuildLevel(input.guildXpBefore + (met ? input.guildXpGained : 0))
  return {
    eventId: input.eventId,
    total: input.total,
    goal: input.goal,
    met,
    membersJoined: input.membersJoined,
    nobodyJoined,
    milestone: met
      ? milestoneOf(input.guildXpBefore + input.guildXpGained)
      : milestoneOf(input.guildXpBefore),
    bonusPercent: met ? after.xpBonusPercent : before.xpBonusPercent,
    bonusScope: 'guild_score',
    reachedNewMilestone: met && after.level > before.level,
  }
}

/** The next milestone the group has not reached yet, so the result card can say what comes next. */
export function nextMilestone(
  guildXp: number,
): { level: number; title: string; xpRequired: number } | null {
  const current = calculateGuildLevel(guildXp)
  const next = GUILD_LEVEL_MILESTONES.find((m) => m.xpRequired > current.xpRequired)
  return next ? { level: next.level, title: next.title, xpRequired: next.xpRequired } : null
}

/**
 * A member's own contribution, and only theirs: it takes the id, finds that one row and returns one
 * number. Nobody else's number can be asked for through this function because it never returns a
 * collection.
 */
export function ownContribution(
  contributions: { memberId: string; amount: number }[],
  memberId: string,
): number | null {
  const mine = contributions.find((entry) => entry.memberId === memberId)
  return mine ? mine.amount : null
}

/** True when a payload would rank people, so a caller can refuse to build one. */
export function ranksMembers(payload: unknown): boolean {
  const seen = new Set<unknown>()
  const walk = (value: unknown): boolean => {
    if (Array.isArray(value)) {
      if (seen.has(value)) return false
      seen.add(value)
      return value.some((entry) => {
        if (entry && typeof entry === 'object') {
          const keys = Object.keys(entry as Record<string, unknown>)
          const namesAPerson = keys.some((key) =>
            ['memberId', 'alias', 'rank', 'position', 'contributor'].includes(key),
          )
          if (namesAPerson) return true
        }
        return walk(entry)
      })
    }
    if (value && typeof value === 'object') {
      if (seen.has(value)) return false
      seen.add(value)
      return Object.values(value as Record<string, unknown>).some(walk)
    }
    return false
  }
  return walk(payload)
}

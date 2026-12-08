/**
 * @fileoverview Multiplayer Guilds, 1v1 Duels & Seasonal Progression Engine.
 *
 * Provides domain logic for:
 * - Study Guild clan leveling & pooled XP milestone formulas
 * - 1v1 Review Duel speed-scoring & Elo rating recalculation
 * - 30-Tier Seasonal Motivation Pass progression and reward unlocks
 */
/** One validation problem: the field, and what is wrong with it. */
export interface GuildIssue {
  path: (string | number)[]
  message: string
}

type Validated<T> = { data: T } | { issues: GuildIssue[] }

/**
 * The shape the callers use: `safeParse` reports, `parse` throws. A hand-written validator satisfies
 * it, so these schemas can stop being zod without a caller changing.
 */
export type GuildParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: readonly GuildIssue[] } }

export interface GuildSchema<T> {
  safeParse(raw: unknown): GuildParseResult<T>
  parse(raw: unknown): T
}

function asGuildSchema<T>(validate: (raw: unknown) => Validated<T>): GuildSchema<T> {
  return {
    safeParse(raw: unknown) {
      const parsed = validate(raw)
      if ('issues' in parsed) return { success: false, error: { issues: parsed.issues } }
      return { success: true, data: parsed.data }
    },
    parse(raw: unknown): T {
      const parsed = validate(raw)
      if ('issues' in parsed) {
        const first = parsed.issues[0]
        const where = first.path.length > 0 ? first.path.join('.') : '(root)'
        throw new Error(`Invalid guild input at ${where}: ${first.message}`)
      }
      return parsed.data
    },
  }
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

export const GUILD_ROLES = ['leader', 'officer', 'member'] as const

export type GuildRole = (typeof GUILD_ROLES)[number]

export function validateGuildRole(raw: unknown): Validated<GuildRole> {
  if (typeof raw !== 'string' || !GUILD_ROLES.includes(raw as GuildRole)) {
    return { issues: [{ path: [], message: `Expected one of ${GUILD_ROLES.join(' | ')}` }] }
  }
  return { data: raw as GuildRole }
}

export const guildRoleSchema = asGuildSchema(validateGuildRole)

export interface Guild {
  id: number
  name: string
  tag: string
  description?: string
  totalXp: number
  level: number
  avatarEmoji: string
}

/** What an absent field falls back to - the `.default(...)` of the schema this replaced. */
const GUILD_DEFAULTS = { totalXp: 0, level: 1, avatarEmoji: '🛡️' } as const

function readBoundedString(
  raw: Record<string, unknown>,
  field: string,
  min: number,
  max: number,
  issues: GuildIssue[],
): string | undefined {
  const value = raw[field]
  if (typeof value !== 'string') {
    issues.push({ path: [field], message: 'Expected a string' })
    return undefined
  }
  if (value.length < min) {
    issues.push({ path: [field], message: `String must contain at least ${min} character(s)` })
    return undefined
  }
  if (value.length > max) {
    issues.push({ path: [field], message: `String must contain at most ${max} character(s)` })
    return undefined
  }
  return value
}

/**
 * Validate one guild. `id` is a positive integer; `name` and `tag` are length-bounded strings;
 * `description` may be absent but not null; `totalXp` is a non-negative integer and `level` a
 * positive one, and both fall back to their default when the field is absent or `undefined`, the way
 * `.default(...)` did. Unknown keys are dropped from the parsed object.
 */
export function validateGuild(raw: unknown): Validated<Guild> {
  if (!isPlainObject(raw)) return { issues: [{ path: [], message: 'Expected an object' }] }
  const issues: GuildIssue[] = []

  const id = raw.id
  if (typeof id !== 'number' || !Number.isInteger(id)) {
    issues.push({ path: ['id'], message: 'Expected an integer' })
  } else if (id <= 0) {
    issues.push({ path: ['id'], message: 'Number must be greater than 0' })
  }

  const name = readBoundedString(raw, 'name', 2, 30, issues)
  const tag = readBoundedString(raw, 'tag', 2, 6, issues)

  let description: string | undefined
  if (raw.description !== undefined) {
    description = readBoundedString(raw, 'description', 0, 200, issues)
  }

  let totalXp: number = GUILD_DEFAULTS.totalXp
  if (raw.totalXp !== undefined) {
    const value = raw.totalXp
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      issues.push({ path: ['totalXp'], message: 'Expected an integer' })
    } else if (value < 0) {
      issues.push({ path: ['totalXp'], message: 'Number must be greater than or equal to 0' })
    } else {
      totalXp = value
    }
  }

  let level: number = GUILD_DEFAULTS.level
  if (raw.level !== undefined) {
    const value = raw.level
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      issues.push({ path: ['level'], message: 'Expected an integer' })
    } else if (value <= 0) {
      issues.push({ path: ['level'], message: 'Number must be greater than 0' })
    } else {
      level = value
    }
  }

  let avatarEmoji: string = GUILD_DEFAULTS.avatarEmoji
  if (raw.avatarEmoji !== undefined) {
    if (typeof raw.avatarEmoji !== 'string') {
      issues.push({ path: ['avatarEmoji'], message: 'Expected a string' })
    } else {
      avatarEmoji = raw.avatarEmoji
    }
  }

  if (issues.length > 0) return { issues }

  const data: Guild = {
    id: id as number,
    name: name as string,
    tag: tag as string,
    totalXp,
    level,
    avatarEmoji,
  }
  if (description !== undefined) data.description = description
  return { data }
}

export const guildSchema = asGuildSchema(validateGuild)

export interface GuildLevelMilestone {
  level: number
  xpRequired: number
  title: string
  xpBonusPercent: number
}

export const GUILD_LEVEL_MILESTONES: readonly GuildLevelMilestone[] = [
  { level: 1, xpRequired: 0, title: 'Novice Clan', xpBonusPercent: 0 },
  { level: 2, xpRequired: 1_000, title: 'Study Circle', xpBonusPercent: 2 },
  { level: 3, xpRequired: 3_500, title: 'Knowledge Syndicate', xpBonusPercent: 5 },
  { level: 4, xpRequired: 8_000, title: 'Scholars Guild', xpBonusPercent: 8 },
  { level: 5, xpRequired: 16_000, title: 'Master Academy', xpBonusPercent: 12 },
  { level: 6, xpRequired: 30_000, title: 'Grand Order', xpBonusPercent: 15 },
]

/**
 * Calculates a guild's level based on cumulative pooled study XP.
 */
export function calculateGuildLevel(totalXp: number): GuildLevelMilestone {
  let current = GUILD_LEVEL_MILESTONES[0]!
  for (const m of GUILD_LEVEL_MILESTONES) {
    if (totalXp >= m.xpRequired) {
      current = m
    } else {
      break
    }
  }
  return current
}

/**
 * Calculates score for a 1v1 review duel round.
 * Score = 100 for correct recall + speed bonus (up to 50 pts for recall under 2000ms).
 */
export function calculateDuelRoundScore(isCorrect: boolean, timeMs: number): number {
  if (!isCorrect) return 0
  const baseScore = 100
  const speedBonus = Math.max(0, Math.min(50, Math.round((3000 - timeMs) / 40)))
  return baseScore + speedBonus
}

/**
 * Standard Elo rating calculation for 1v1 review duels.
 *
 * @param playerRating - Current rating of player
 * @param opponentRating - Current rating of opponent
 * @param outcome - 1.0 for win, 0.5 for draw, 0.0 for loss
 * @param kFactor - K-factor weighting (default 32)
 */
export function calculateElo(
  playerRating: number,
  opponentRating: number,
  outcome: 1.0 | 0.5 | 0.0,
  kFactor = 32,
): number {
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400))
  const change = Math.round(kFactor * (outcome - expected))
  return Math.max(100, playerRating + change)
}

export interface SeasonTier {
  tier: number
  xpThreshold: number
  rewardName: string
  rewardType: 'badge' | 'theme' | 'perk' | 'custom_sound'
}

/**
 * Generates the 30 tiers for a Seasonal Study Pass.
 * Tiers scale linearly with slight curvature (100 XP per tier up to 3,000 XP).
 */
export function generateSeasonTiers(totalTiers = 30): SeasonTier[] {
  const tiers: SeasonTier[] = []
  for (let t = 1; t <= totalTiers; t++) {
    const xpThreshold = t * 100
    let rewardName = `Study Pass Tier ${t}`
    let rewardType: SeasonTier['rewardType'] = 'badge'

    if (t === 5) {
      rewardName = 'Cyberpunk Emerald Theme'
      rewardType = 'theme'
    } else if (t === 10) {
      rewardName = 'Streak Shield (+1 Freeze)'
      rewardType = 'perk'
    } else if (t === 15) {
      rewardName = 'Chime Synthesizer Pack'
      rewardType = 'custom_sound'
    } else if (t === 20) {
      rewardName = 'Solarized Amber Theme'
      rewardType = 'theme'
    } else if (t === 25) {
      rewardName = '2x XP Boost (Weekend)'
      rewardType = 'perk'
    } else if (t === 30) {
      rewardName = 'Grandmaster Scholar Crown'
      rewardType = 'badge'
    }

    tiers.push({
      tier: t,
      xpThreshold,
      rewardName,
      rewardType,
    })
  }
  return tiers
}

/**
 * Calculates current tier achieved given seasonal accumulated XP.
 */
export function calculateSeasonProgress(
  seasonXp: number,
  totalTiers = 30,
): {
  currentTier: number
  nextTierXp: number
  percentToNext: number
} {
  const tier = Math.min(totalTiers, Math.max(0, Math.floor(seasonXp / 100)))
  const nextTierXp = (tier + 1) * 100
  const currentTierBaseXp = tier * 100
  const percentToNext =
    tier >= totalTiers
      ? 100
      : Math.min(100, Math.max(0, Math.round(((seasonXp - currentTierBaseXp) / 100) * 100)))

  return {
    currentTier: tier,
    nextTierXp,
    percentToNext,
  }
}

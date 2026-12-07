/**
 * Learning HUB — Solo Boss Battle engine (pure domain logic).
 *
 * Derives combat progress, hits, criticals, and damage directly from review log events.
 * Connects spaced repetition performance to epic boss battles without extra grind.
 */
export interface BossProfile {
  key: string
  name: string
  title: string
  maxHp: number
  attackPower: number
  description: string
  avatar: string
  rewardXp: number
}

export const BOSS_ROSTER: Record<string, BossProfile> = {
  chronos: {
    key: 'chronos',
    name: 'Chronos',
    title: 'The Time Eater',
    maxHp: 200,
    attackPower: 12,
    description:
      'Devours spare moments and feeds on procrastination. High review accuracy weakens his temporal shield.',
    avatar: '⏳',
    rewardXp: 150,
  },
  hydra: {
    key: 'hydra',
    name: 'Hydra of Distraction',
    title: 'Multi-Headed Impulse',
    maxHp: 400,
    attackPower: 18,
    description:
      'Every time you lose focus, two new distractions sprout. Fast and decisive answers sever its heads.',
    avatar: '🐉',
    rewardXp: 300,
  },
  goliath: {
    key: 'goliath',
    name: 'Goliath of Forgetting',
    title: 'The Ebbinghaus Titan',
    maxHp: 650,
    attackPower: 22,
    description:
      'An ancient colossus that personifies the exponential forgetting curve. Only high-stability retention can topple him.',
    avatar: '🗿',
    rewardXp: 500,
  },
}

export interface ReviewCombatInput {
  id: number
  grade: number // 1..4 (FSRS rating)
  timeMs?: number
}

export interface CombatTurnResult {
  playerDamageDealt: number
  bossDamageDealt: number
  critCount: number
  hitsCount: number
  missesCount: number
}

/**
 * Derives combat damage dealt to the boss and taken by the player from a list of review ratings.
 */
export function calculateCombatTurn(
  reviews: ReviewCombatInput[],
  boss: BossProfile,
): CombatTurnResult {
  let playerDamageDealt = 0
  let bossDamageDealt = 0
  let critCount = 0
  let hitsCount = 0
  let missesCount = 0

  for (const r of reviews) {
    if (r.grade === 4) {
      // Easy = Critical Hit
      critCount++
      hitsCount++
      playerDamageDealt += 35
      // Speed bonus if answered in under 4 seconds
      if (r.timeMs && r.timeMs < 4000) {
        playerDamageDealt += 5
      }
    } else if (r.grade === 3) {
      // Good = Solid Hit
      hitsCount++
      playerDamageDealt += 20
      if (r.timeMs && r.timeMs < 4000) {
        playerDamageDealt += 5
      }
    } else if (r.grade === 2) {
      // Hard = Glancing Hit
      hitsCount++
      playerDamageDealt += 10
    } else {
      // Again (Grade 1) = Miss + Boss Counterattack
      missesCount++
      bossDamageDealt += boss.attackPower
    }
  }

  return {
    playerDamageDealt,
    bossDamageDealt,
    critCount,
    hitsCount,
    missesCount,
  }
}

export type BossBattleStatus = 'active' | 'victory' | 'defeat'

const BOSS_BATTLE_STATUSES: readonly BossBattleStatus[] = ['active', 'victory', 'defeat']

export interface BossBattleState {
  id?: number
  bossKey: string
  currentHp: number
  maxHp: number
  playerHp: number
  status: BossBattleStatus
}

/** One validation problem: the field, and what is wrong with it. */
interface BossIssue {
  path: (string | number)[]
  message: string
}

/**
 * Validate one battle state. Every hit point is a finite number and may be negative - the schema
 * never bounded them, and a state captured mid-turn can sit below zero before the engine ends it.
 * `id` is the only optional field, and an absent one is left out of the parsed object rather than
 * carried as `undefined`.
 */
export function validateBossBattleState(
  raw: unknown,
): { data: BossBattleState } | { issues: BossIssue[] } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { issues: [{ path: [], message: 'Expected an object' }] }
  }
  const record = raw as Record<string, unknown>
  const issues: BossIssue[] = []

  let id: number | undefined
  if (record.id !== undefined) {
    if (typeof record.id !== 'number' || !Number.isFinite(record.id)) {
      issues.push({ path: ['id'], message: 'Expected a finite number' })
    } else {
      id = record.id
    }
  }

  if (typeof record.bossKey !== 'string') {
    issues.push({ path: ['bossKey'], message: 'Expected a string' })
  }

  const numbers: Record<string, number> = {}
  for (const field of ['currentHp', 'maxHp', 'playerHp'] as const) {
    const value = record[field]
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      issues.push({ path: [field], message: 'Expected a finite number' })
    } else {
      numbers[field] = value
    }
  }

  if (
    typeof record.status !== 'string' ||
    !BOSS_BATTLE_STATUSES.includes(record.status as BossBattleStatus)
  ) {
    issues.push({
      path: ['status'],
      message: `Expected one of ${BOSS_BATTLE_STATUSES.join(' | ')}`,
    })
  }

  if (issues.length > 0) return { issues }

  const data: BossBattleState = {
    bossKey: record.bossKey as string,
    currentHp: numbers.currentHp,
    maxHp: numbers.maxHp,
    playerHp: numbers.playerHp,
    status: record.status as BossBattleStatus,
  }
  if (id !== undefined) data.id = id
  return { data }
}

/**
 * The shape the callers use: `safeParse` reports, `parse` throws. Unknown keys are dropped, as the
 * object schema dropped them.
 */
export const bossBattleStateSchema = {
  safeParse(
    raw: unknown,
  ):
    | { success: true; data: BossBattleState }
    | { success: false; error: { issues: readonly BossIssue[] } } {
    const parsed = validateBossBattleState(raw)
    if ('issues' in parsed) return { success: false, error: { issues: parsed.issues } }
    return { success: true, data: parsed.data }
  },
  parse(raw: unknown): BossBattleState {
    const parsed = validateBossBattleState(raw)
    if ('issues' in parsed) {
      const first = parsed.issues[0]
      const where = first.path.length > 0 ? first.path.join('.') : '(root)'
      throw new Error(`Invalid boss battle state at ${where}: ${first.message}`)
    }
    return parsed.data
  },
}

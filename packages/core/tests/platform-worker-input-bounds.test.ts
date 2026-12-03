import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  boundedInt,
  clampsInsteadOfRefusing,
  STATS_BOUNDS,
  WORKER_ID_PATTERN,
} from '../src/platform-worker-input-bounds'

const workerSource = readFileSync(
  new URL('../../../apps/worker/src/validation.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1004 worker public input validation', () => {
  it('acceptance 1: out-of-range values are refused, not clamped', () => {
    expect(
      boundedInt(-1, STATS_BOUNDS.weeklyXp.min, STATS_BOUNDS.weeklyXp.max, 'weeklyXp'),
    ).toEqual({ ok: false, error: 'weeklyXp must be 0-1000000' })
    expect(boundedInt(1.5, 0, 1_000_000, 'weeklyXp')).toEqual({
      ok: false,
      error: 'weeklyXp must be an integer',
    })
    expect(clampsInsteadOfRefusing()).toBe(false)
  })

  it('acceptance 2: an alias over 40 characters is refused', () => {
    expect(boundedInt(41, STATS_BOUNDS.alias.min, STATS_BOUNDS.alias.max, 'alias').ok).toBe(false)
  })

  it('rule 3: ids match the 1-64 character pattern', () => {
    expect(WORKER_ID_PATTERN.test('usr_self')).toBe(true)
    expect(WORKER_ID_PATTERN.test('a'.repeat(64))).toBe(true)
    expect(WORKER_ID_PATTERN.test('a'.repeat(65))).toBe(false)
    expect(WORKER_ID_PATTERN.test('has space')).toBe(false)
  })

  it('acceptance 3: every bound here matches the shipped worker source', () => {
    const block = /STATS_LIMITS = \{([\s\S]*?)\}/.exec(workerSource)?.[1] ?? ''
    const shipped = Object.fromEntries(
      [...block.matchAll(/(\w+): ([\d_]+)/g)].map(([, key, value]) => [
        key,
        Number(value.replaceAll('_', '')),
      ]),
    )
    expect(shipped).toEqual({
      weeklyXp: STATS_BOUNDS.weeklyXp.max,
      streak: STATS_BOUNDS.streak.max,
      level: STATS_BOUNDS.level.max,
      alias: STATS_BOUNDS.alias.max,
    })
    const pattern = /export const ID_PATTERN = (\/.*\/)/.exec(workerSource)?.[1] ?? ''
    expect(pattern).toBe(WORKER_ID_PATTERN.toString())
  })
})

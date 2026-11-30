import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Guard for lane L5 (spec 11 and 27). Every table a migration in this lane creates is
 * device local: a session, a scan, a step-up proof, a region challenge or a token belongs
 * to the device that made it. Merging one in from another device would resurrect state
 * that ended, or carry a proof that was never given here.
 *
 * Both sides are read from source, so a new migration in this range that forgets the skip
 * list fails here instead of shipping.
 */
const here = dirname(fileURLToPath(import.meta.url))
const MIGRATIONS = resolve(here, '../../../packages/db/src/migrations')
const SYNC = resolve(here, '../../../packages/db/src/sync.ts')

/** Tables created by this lane's migrations (088-097). */
function laneTables(): string[] {
  const files = readdirSync(MIGRATIONS).filter((f) => /^0(8[89]|9[0-7])-.*\.ts$/.test(f))
  const tables = new Set<string>()
  for (const file of files) {
    const text = readFileSync(join(MIGRATIONS, file), 'utf8')
    for (const m of text.matchAll(/CREATE TABLE IF NOT EXISTS "([a-z_]+)"/g)) tables.add(m[1])
  }
  return [...tables].sort()
}

/** The names inside the SKIP_TABLES set literal. */
function skipTables(): Set<string> {
  const text = readFileSync(SYNC, 'utf8')
  const start = text.indexOf('const SKIP_TABLES = new Set([')
  expect(start).toBeGreaterThan(-1)
  const end = text.indexOf('])', start)
  const block = text.slice(start, end)
  return new Set([...block.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]))
}

describe('L5 tables stay device local in sync (SKIP_TABLES)', () => {
  it('every table from migrations 088-097 is skipped', () => {
    const tables = laneTables()
    expect(tables.length).toBeGreaterThan(0)
    const skip = skipTables()
    expect(tables.filter((t) => !skip.has(t))).toEqual([])
  })

  it('keeps the sessions tables skipped wherever their migration is on the branch', () => {
    const skip = skipTables()
    const lane = laneTables()
    const sessions = ['user_sessions', 'file_scan_states', 'step_up_proofs', 'step_up_failures']
    for (const table of sessions.filter((t) => lane.includes(t))) {
      expect(skip.has(table)).toBe(true)
    }
  })
})

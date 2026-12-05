/**
 * The seed against a real database (spec 22.9 REL-1008).
 *
 * The seed is a script, not a function, so the honest way to test it is to run it: twice, against a
 * temporary database, and compare what the database holds after each run. That is the only evidence
 * for the two rules that matter here - running it twice does not duplicate rows, and a fresh
 * environment comes up with at least one row in every table the app reads on first run.
 *
 * The production refusal is tested at the runner, not only as a pure function: the guard already has
 * its own unit test, and this asserts the script actually stops when the environment says production.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

const DB_PACKAGE = join(__dirname, '..')

/** The tables the app reads on first run; the seed is what puts a row in each. */
const FIRST_RUN_TABLES = [
  'quotes',
  'achievements',
  'distraction_apps',
  'mnemonic_tables',
  'user_settings',
]

interface RunResult {
  readonly stdout: string
  readonly stderr: string
  readonly status: number
}

/** Run the seed script against one database path, the way `npm run db:seed` does. */
function runSeed(databasePath: string, env: Record<string, string> = {}): RunResult {
  try {
    const stdout = execFileSync('npx', ['tsx', 'src/seed.ts'], {
      cwd: DB_PACKAGE,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 90_000,
      env: { ...process.env, LEARNING_HUB_DB: databasePath, NODE_ENV: 'test', ...env },
    })
    return { stdout, stderr: '', status: 0 }
  } catch (error) {
    const failure = error as { stdout?: string; stderr?: string; status?: number }
    return {
      stdout: failure.stdout ?? '',
      stderr: failure.stderr ?? '',
      status: failure.status ?? 1,
    }
  }
}

async function counts(databasePath: string): Promise<Record<string, number>> {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: databasePath })
  const result: Record<string, number> = {}
  for (const table of FIRST_RUN_TABLES) {
    const rows = db.all<{ n: number }>(sql.raw(`SELECT COUNT(*) AS n FROM ${table}`))
    result[table] = Number(rows[0]?.n ?? 0)
  }
  return result
}

describe('the seed', () => {
  it('is idempotent: a second run adds no rows and says so', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'seed-run-')), 'db.sqlite')

    const first = runSeed(path)
    expect(first.status).toBe(0)
    expect(first.stdout).toMatch(/\[seed\] ok — quotes: \d+/)
    const afterFirst = await counts(path)

    const second = runSeed(path)
    expect(second.status).toBe(0)
    // The count line reports the rows it added, so a run that duplicated rows would say so.
    expect(second.stdout).toMatch(/\(\+0 new\)/)
    const afterSecond = await counts(path)

    expect(afterSecond).toEqual(afterFirst)
    for (const table of FIRST_RUN_TABLES) expect(afterFirst[table]).toBeGreaterThan(0)
  }, 180_000)

  it('refuses a production environment at the runner, not just in the guard', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'seed-prod-')), 'db.sqlite')
    const result = runSeed(path, { NODE_ENV: 'production' })
    expect(result.status).not.toBe(0)
    expect(`${result.stdout}${result.stderr}`).toContain('refused by LH_ALLOW_PRODUCTION_SEED')
  }, 120_000)
})

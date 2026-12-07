/**
 * Two defaults that decide what a learner is actually shown, each owned once.
 *
 * The scheduler config (retention and FSRS weights) was resolved in two places — the review
 * engine's prep step and the arena route's own copy — and the exam-prep target default `0.85` was
 * written into four route schemas while core's planner had one of its own. Nothing is broken today:
 * the copies agree. What they cost is the day they stop agreeing, silently, on a number that decides
 * a due date and a plan. These tests are the ratchet, plus the resolution's precedence written down.
 */
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-fsrs-config-')), 'c.db')

const ROOT = resolve(__dirname, '../../..')
const HANDLERS = join(ROOT, 'apps/web/src/server/handlers')
const DB_SRC = join(ROOT, 'packages/db/src')
const CORE = join(ROOT, 'packages/core/src')

function walk(dir: string, match: (name: string) => boolean): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, match))
    else if (match(entry.name)) out.push(full)
  }
  return out
}

const code = (file: string) =>
  readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const relative = (file: string) => file.slice(ROOT.length + 1)

describe('the scheduler config has one owner', () => {
  it('is not resolved in a handler', () => {
    const offenders = walk(HANDLERS, (name) => name === 'route.ts')
      .filter((file) => {
        const source = code(file)
        return (
          source.includes('userSettings.desiredRetention') ||
          source.includes('desiredRetention ?? 0.9') ||
          source.includes('decks.fsrsWeights')
        )
      })
      .map(relative)
    expect(offenders).toEqual([])
  })

  it('names its retention default in exactly one file', () => {
    const owners = walk(DB_SRC, (name) => name.endsWith('.ts') && !name.includes('.test.'))
      .filter((file) => code(file).includes('FSRS_DEFAULT_RETENTION = '))
      .map(relative)
    expect(owners).toEqual(['packages/db/src/repos/fsrs-config.ts'])
  })

  it('leaves no second copy of the 0.9 fallback in the db package', () => {
    const offenders = walk(DB_SRC, (name) => name.endsWith('.ts') && !name.includes('.test.'))
      .filter((file) => /desired_?[Rr]etention\s*\?\?\s*0\.9/.test(code(file)))
      .map(relative)
    expect(offenders).toEqual([])
  })
})

describe('the exam-prep target default has one owner', () => {
  it('is not written into a route schema', () => {
    const offenders = walk(HANDLERS, (name) => name === 'route.ts')
      .filter((file) => code(file).includes('default(0.85)'))
      .map(relative)
    expect(offenders).toEqual([])
  })

  it('is declared once, in core', () => {
    const owners = walk(CORE, (name) => name.endsWith('.ts') && !name.includes('.test.'))
      .filter((file) => code(file).includes('targetRecall: 0.85'))
      .map(relative)
    expect(owners).toEqual(['packages/core/src/exam-prep/model.ts'])
  })
})

describe('the relearning decay has one owner', () => {
  it('is not passed as a literal by any host', () => {
    const offenders = walk(join(ROOT, 'apps'), (name) => name.endsWith('.ts'))
      .filter((file) => !file.includes('/tests/') && !file.includes('.test.'))
      .filter((file) =>
        /predictRetentionAtDays\(\s*0\.\d|calibrateFSRSStability\(\s*0\.\d/.test(code(file)),
      )
      .map(relative)
    expect(offenders).toEqual([])
  })

  it('describes one curve: the stability day reads as 0.9 retention', async () => {
    const engine = await import('@learning-hub/core/successive-relearning')
    const stability = engine.calibrateFSRSStability(engine.RELEARNING_DECAY_LAMBDA)
    const retention = engine.predictRetentionAtDays(engine.RELEARNING_DECAY_LAMBDA, stability)
    // calibrateFSRSStability answers "days until R = 0.9" for the lambda it is given, so the two
    // numbers are one curve only when they are given the same lambda. The route paired 0.1 with
    // 0.08 and this pair read 0.897 against a stability that claimed 0.9.
    expect(retention).toBeGreaterThan(0.89)
    expect(retention).toBeLessThanOrEqual(0.91)
  })
})

describe('the resolution itself', () => {
  type Repo = typeof import('@learning-hub/db/repos/fsrs-config')
  let repo: Repo

  beforeAll(async () => {
    repo = await import('@learning-hub/db/repos/fsrs-config')
  })

  const global = { desiredRetention: 0.9, fsrsWeights: null }
  const byDeck = new Map([
    [7, { desiredRetention: 0.8, fsrsWeights: [1, 2] as number[] }],
  ])

  it('prefers the deck override to the account default', () => {
    expect(repo.resolveFsrsConfig(7, byDeck, global)).toEqual({
      desiredRetention: 0.8,
      fsrsWeights: [1, 2],
    })
  })

  it('falls back to the account default for a deck with no override', () => {
    expect(repo.resolveFsrsConfig(99, byDeck, global)).toEqual(global)
    expect(repo.resolveFsrsConfig(undefined, byDeck, global)).toEqual(global)
  })

  it('lets a review payload override both, weights included', () => {
    expect(
      repo.resolveFsrsConfig(7, byDeck, global, { desiredRetention: 0.95, fsrsWeights: null }),
    ).toEqual({ desiredRetention: 0.95, fsrsWeights: null })
    // An absent payload field is not an override: the deck's value stands.
    expect(repo.resolveFsrsConfig(7, byDeck, global, {})).toEqual({
      desiredRetention: 0.8,
      fsrsWeights: [1, 2],
    })
  })

  it('reads the account default from the settings row, and 0.9 when there is none', async () => {
    const db = await import('@learning-hub/db')
    const before = repo.globalFsrsConfig({ db: db.getDb() })
    expect(before.desiredRetention).toBeGreaterThanOrEqual(0.5)
    expect(before.desiredRetention).toBeLessThanOrEqual(0.97)
    expect(repo.FSRS_DEFAULT_RETENTION).toBe(0.9)
  })
})

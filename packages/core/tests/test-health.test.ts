/**
 * Test health (spec 22/12): flake reports, cause classification, suite
 * durations and the retry rule.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_ATTEMPTS,
  buildFlakeReport,
  checkSuiteDurations,
  classifyFlake,
  shouldRetry,
  summarizeAttempts,
  type TestAttempt,
} from '../src/test-health'

const attempt = (over: Partial<TestAttempt> = {}): TestAttempt => ({
  file: 'packages/core/tests/a.test.ts',
  test: 'adds two numbers',
  attempt: 1,
  passed: true,
  durationMs: 10,
  env: 'ci',
  ...over,
})

describe('summarizeAttempts (REL-1401)', () => {
  it('records a retry instead of hiding it', () => {
    const summaries = summarizeAttempts([
      attempt({ attempt: 1, passed: false, durationMs: 100 }),
      attempt({ attempt: 2, passed: true, durationMs: 20 }),
    ])
    expect(summaries).toHaveLength(1)
    expect(summaries[0]).toMatchObject({ attempts: 2, failures: 1, flaky: true, wastedMs: 20 })
  })

  it('does not call a test flaky when it only ever failed', () => {
    const summaries = summarizeAttempts([
      attempt({ attempt: 1, passed: false }),
      attempt({ attempt: 2, passed: false }),
    ])
    expect(summaries[0]?.flaky).toBe(false)
    expect(summaries[0]?.failures).toBe(2)
  })

  it('keeps tests from different files apart', () => {
    const summaries = summarizeAttempts([
      attempt(),
      attempt({ file: 'packages/db/tests/b.test.ts' }),
    ])
    expect(summaries).toHaveLength(2)
  })
})

describe('the flake report (REL-1402)', () => {
  it('orders by cost: a failure costs more than a slow retry', () => {
    const report = buildFlakeReport([
      attempt({ test: 'cheap retry', attempt: 1, passed: false, durationMs: 50 }),
      attempt({ test: 'cheap retry', attempt: 2, passed: true, durationMs: 50 }),
      attempt({ test: 'broken', attempt: 1, passed: false, durationMs: 5 }),
      attempt({ test: 'broken', attempt: 2, passed: false, durationMs: 5 }),
    ])
    expect(report[0]?.test).toBe('broken')
    expect(report[1]?.test).toBe('cheap retry')
    expect(report[0]?.cost).toBeGreaterThan(report[1]?.cost ?? 0)
  })

  it('leaves out a test that passed first time', () => {
    expect(buildFlakeReport([attempt()])).toEqual([])
  })

  it('keeps only the top N', () => {
    const attempts = Array.from({ length: 5 }, (_, i) =>
      attempt({ test: `t${i}`, attempt: 1, passed: false, durationMs: i }),
    )
    expect(buildFlakeReport(attempts, { topN: 2 })).toHaveLength(2)
  })
})

describe('telling the causes apart (REL-1405)', () => {
  it('calls a network timeout on CI that passed elsewhere an environment flake', () => {
    expect(
      classifyFlake({ error: 'Request timed out after 30000ms', env: 'ci', passedElsewhere: true }),
    ).toBe('environment')
  })

  it('calls a deterministic assertion failure a test flake', () => {
    expect(classifyFlake({ error: 'expected 2 to be 3', env: 'ci', passedElsewhere: false })).toBe(
      'test',
    )
  })

  it('says unknown rather than guessing', () => {
    expect(classifyFlake({ env: 'local', passedElsewhere: false })).toBe('unknown')
  })
})

describe('suite durations (REL-1407)', () => {
  const budget = 20 * 60_000

  it('reports a suite over the job budget', () => {
    const check = checkSuiteDurations(
      [
        { suite: 'web', durationMs: 25 * 60_000 },
        { suite: 'core', durationMs: 60_000 },
      ],
      budget,
    )
    expect(check.overBudget.map((s) => s.suite)).toEqual(['web'])
    expect(check.slowest[0]?.suite).toBe('web')
  })

  it('flags a suite that is tight even when it still fits', () => {
    const check = checkSuiteDurations([{ suite: 'web', durationMs: 17 * 60_000 }], budget)
    expect(check.overBudget.map((s) => s.suite)).toEqual(['web'])
    expect(check.tightestShare).toBeCloseTo(0.85, 2)
  })

  it('is quiet when every suite is comfortably inside', () => {
    const check = checkSuiteDurations([{ suite: 'core', durationMs: 60_000 }], budget)
    expect(check.overBudget).toEqual([])
    expect(check.tightestShare).toBeCloseTo(0.05, 2)
  })
})

describe('the retry rule (REL-1401)', () => {
  it(`allows at most ${MAX_ATTEMPTS} attempts and never retries a pass`, () => {
    expect(shouldRetry(attempt({ attempt: 1, passed: false }))).toBe(true)
    expect(shouldRetry(attempt({ attempt: MAX_ATTEMPTS, passed: false }))).toBe(false)
    expect(shouldRetry(attempt({ attempt: 1, passed: true }))).toBe(false)
  })
})

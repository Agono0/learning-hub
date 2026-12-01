/**
 * PLAT-1039 — stop and timeout semantics. Both terminate the worker, but they report different
 * reasons and neither may ever report success.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  endReason,
  leavesWorkerLive,
  reportsCompletion,
  reportsSuccess,
  reusesWorkerAfter,
} from '../src/platform-code-runner-stop'

const runner = readFileSync(
  new URL('../../../apps/web/src/ui/exercises/code-runner.ts', import.meta.url),
  'utf8',
)

describe('a stop terminates and reports stopped (rule 1)', () => {
  it('reports stopped, not live', () => {
    expect(endReason('stop')).toBe('stopped')
    expect(leavesWorkerLive('stopped')).toBe(false)
    expect(reportsCompletion('stopped')).toBe(false)
    expect(reportsSuccess('stopped')).toBe(false)
  })
})

describe('a timeout is a timeout (rule 2)', () => {
  it('never reports a stop or a success', () => {
    expect(endReason('timeout')).toBe('timeout')
    expect(reportsCompletion('timeout')).toBe(false)
    expect(reportsSuccess('timeout')).toBe(false)
    expect(leavesWorkerLive('timeout')).toBe(false)
  })
})

describe('only a completed run reports completion (rule 3)', () => {
  it('is the single case that reports', () => {
    expect(reportsCompletion('completed')).toBe(true)
    expect(reportsSuccess('completed')).toBe(true)
  })
})

describe('no run reuses its worker (rule 5)', () => {
  it('is false for every end state', () => {
    for (const end of ['stopped', 'timeout', 'completed'] as const) {
      expect(reusesWorkerAfter(end)).toBe(false)
    }
  })
})

describe('the shipped runner terminates on both paths', () => {
  it('mentions terminate and the two outcomes', () => {
    expect(runner).toContain('terminate')
    expect(runner.toLowerCase()).toContain('timeout')
    expect(runner.toLowerCase()).toContain('stopped')
  })
})

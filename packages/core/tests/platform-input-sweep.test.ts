/**
 * PLAT-1045 — malformed-input sweep. The allowed outcomes are a 4xx (or a legitimate 2xx); a 5xx
 * or an uncaught throw is a failure, and a rejection must not change state.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  classifyOutcome,
  failedHandlers,
  rejectsCleanly,
  sweepCovers,
} from './contracts/platform-input-sweep'

const sweep = readFileSync(
  new URL('../../../apps/web/tests/malformed-input-routes.test.ts', import.meta.url),
  'utf8',
)

describe('the sweep refuses 500s and throws (rule 2)', () => {
  it('classifies each outcome', () => {
    expect(classifyOutcome(200, false)).toBe('pass')
    expect(classifyOutcome(400, false)).toBe('pass')
    expect(classifyOutcome(404, false)).toBe('pass')
    expect(classifyOutcome(500, false)).toBe('fail')
    expect(classifyOutcome(503, false)).toBe('fail')
    expect(classifyOutcome(200, true)).toBe('fail')
  })

  it('reports every failing handler, not the first', () => {
    expect(
      failedHandlers({
        a: { status: 400, threw: false },
        b: { status: 500, threw: false },
        c: { status: 200, threw: true },
      }),
    ).toEqual(['b', 'c'])
  })
})

describe('a rejection leaves the database untouched (rule 4)', () => {
  it('fails when a rejected request changed state', () => {
    expect(rejectsCleanly('pass', 'rows:1', 'rows:1')).toBe(true)
    expect(rejectsCleanly('pass', 'rows:1', 'rows:2')).toBe(false)
    expect(rejectsCleanly('fail', 'rows:1', 'rows:1')).toBe(false)
  })
})

describe('the sweep enumerates routes rather than sampling them (rule 3)', () => {
  it('names the routes it does not cover', () => {
    expect(sweepCovers(['a', 'b', 'c'], ['a', 'b'])).toEqual(['c'])
    expect(sweepCovers(['a'], ['a'])).toEqual([])
  })

  it('the shipped suite is a sweep over handlers, not a single case', () => {
    expect(sweep.toLowerCase()).toContain('handler')
    expect(sweep).toContain('500')
  })
})

import { describe, expect, it } from 'vitest'

import {
  MAX_CLOCK_ALLOWANCES,
  PINNED_TEST_TIME_ZONE,
  determinismSummary,
  scanDeterminism,
} from '../src/test-support/determinism'
import { seededRandom } from './support/random'
import { fakeClock } from './support/time'

function file(text: string): { file: string; text: string } {
  return { file: 'packages/core/tests/fixture.test.ts', text }
}

describe('REL-1406 deterministic time and randomness', () => {
  it('fails a test that reads the real clock directly', () => {
    const result = scanDeterminism([file('const at = Date.now()\nconst d = new Date()\n')])
    expect(result.violations.map((v) => v.call)).toEqual(['Date.now', 'new Date()'])
    expect(result.violations.every((v) => v.kind === 'real-clock')).toBe(true)
    expect(determinismSummary(result).passes).toBe(false)
  })

  it('fails a test that uses an unseeded random', () => {
    const result = scanDeterminism([file('const roll = Math.random()')])
    expect(result.violations).toHaveLength(1)
    expect(result.violations[0]!.kind).toBe('unseeded-random')
  })

  it('passes a test that uses the helpers and the seeded random', () => {
    const result = scanDeterminism([file('const clock = fakeClock("2026-12-01T00:00:00Z")')])
    expect(result.violations).toHaveLength(0)
    expect(determinismSummary(result).passes).toBe(true)
  })

  it('honours an allowance with a written reason and refuses a bare one', () => {
    const target = file('const at = Date.now()')
    const honoured = scanDeterminism(
      [target],
      [{ file: target.file, reason: 'measures a real duration, no clock to fake here' }],
    )
    expect(honoured.violations).toHaveLength(0)
    expect(honoured.honoured).toHaveLength(1)

    const refused = scanDeterminism([target], [{ file: target.file, reason: 'fine' }])
    expect(refused.violations).toHaveLength(1)
    expect(refused.refused).toHaveLength(1)
  })

  it('refuses an allowance that names a file the scan never saw', () => {
    const result = scanDeterminism(
      [file('const x = 1')],
      [{ file: 'some/other.test.ts', reason: 'this file is not scanned at all' }],
    )
    expect(result.refused).toHaveLength(1)
    expect(determinismSummary(result).exceptions).toBe(0)
  })

  it('caps the allowance list', () => {
    const many = Array.from({ length: MAX_CLOCK_ALLOWANCES + 1 }, (_, index) => ({
      file: `packages/core/tests/f${index}.test.ts`,
      reason: 'measures a real duration on purpose',
    }))
    const result = scanDeterminism([], many)
    expect(result.overCap).toBe(true)
    expect(determinismSummary(result).passes).toBe(false)
  })

  it('pins the suite time zone', () => {
    expect(PINNED_TEST_TIME_ZONE).toBe('UTC')
    expect(determinismSummary(scanDeterminism([])).pinnedZone).toBe('UTC')
  })
})

describe('the fake clock and the seeded random', () => {
  it('does not move until the test advances it, and records the moves', () => {
    const clock = fakeClock('2026-12-01T00:00:00.000Z')
    expect(clock.now()).toBe(Date.parse('2026-12-01T00:00:00.000Z'))
    expect(clock.now()).toBe(clock.now())
    clock.advance(1500)
    clock.advance(500)
    expect(clock.iso()).toBe('2026-12-01T00:00:02.000Z')
    expect(clock.advances()).toEqual([1500, 500])
    expect(clock.describe()).toContain('1500 + 500')
  })

  it('refuses to move a fake clock backwards', () => {
    const clock = fakeClock(0)
    expect(() => clock.advance(-1)).toThrow()
  })

  it('gives the same sequence for the same seed and a different one otherwise', () => {
    const a = seededRandom(42)
    const b = seededRandom(42)
    const c = seededRandom(43)
    const seqA = [a.next(), a.next(), a.next()]
    const seqB = [b.next(), b.next(), b.next()]
    expect(seqA).toEqual(seqB)
    expect(seqA).not.toEqual([c.next(), c.next(), c.next()])
    expect(seededRandom(7).describe()).toBe('seeded random 7')
  })

  it('keeps the seeded random inside its bounds', () => {
    const random = seededRandom(1)
    for (let index = 0; index < 50; index += 1) {
      const value = random.next()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
      expect(random.int(6)).toBeLessThan(6)
    }
    expect(() => random.pick([])).toThrow()
  })
})

import { describe, expect, it } from 'vitest'
import { profileHealth } from '../src/exam-sim/health'

const pool = [
  ...Array.from({ length: 10 }, (_, i) => ({ id: i + 1, type: 'mcq' })),
  ...Array.from({ length: 2 }, (_, i) => ({ id: 100 + i, type: 'essay' })),
]

describe('profile health check (spec 24/02 ARE-017)', () => {
  it('passes a section the pool can fill', () => {
    const [s] = profileHealth(
      [{ name: 'A', spec: { count: 5, mix: [{ type: 'mcq', weight: 1 }] } }],
      pool,
    )
    expect(s!.flagged).toBe(false)
    expect(s!.worstFill).toBe(1)
    expect(s!.hint).toBeNull()
  })

  it('names an empty section and says what is short', () => {
    const [s] = profileHealth(
      [{ name: 'Part 2', spec: { count: 4, mix: [{ type: 'matching', weight: 1 }] } }],
      pool,
    )
    expect(s!.name).toBe('Part 2')
    expect(s!.flagged).toBe(true)
    expect(s!.worstFill).toBe(0)
    expect(s!.hint).toMatch(/matching/)
  })

  it('flags a partly filled section and handles zero count and bad runs', () => {
    const [s] = profileHealth(
      [{ name: 'B', spec: { count: 6, mix: [{ type: 'essay', weight: 1 }] } }],
      pool,
      -1,
    )
    expect(s!.flagged).toBe(true)
    expect(s!.worstFill).toBeCloseTo(2 / 6)
    const [z] = profileHealth([{ name: 'Z', spec: { count: 0, mix: [] } }], pool)
    expect(z!.flagged).toBe(true)
  })
})

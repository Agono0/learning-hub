import { describe, expect, it } from 'vitest'
import { fireflyDrift } from '../src/lib/three/firefly-step'

describe('fireflyDrift (spec 07/MKT-39601)', () => {
  it('a second of frames covers the same distance at 60 Hz and 120 Hz', () => {
    const run = (fps: number) => {
      let x = 0
      for (let i = 0; i < fps; i++) x += fireflyDrift(0, 0.3, 1 / fps).dx
      return x
    }
    expect(run(120)).toBeCloseTo(run(60), 6)
  })
  it('a long pause does not throw the fireflies across the map', () => {
    expect(Math.abs(fireflyDrift(0, 1, 30).dx)).toBeLessThan(0.03)
  })
})

import { describe, expect, it } from 'vitest'
import { seeded } from '../src/lib/three/terrain-hash'

// A change to the hash moves every flower on every island: it must be a visible decision.
const GOLDEN = [
  0.794715, 0.789489, 0.927272, 0.017858, 0.642988, 0.612836, 0.882252, 0.674411, 0.953693,
  0.643844, 0.888232, 0.945164, 0.250733, 0.093906, 0.769723, 0.895817, 0.621942, 0.57316, 0.813818,
  0.851253,
]

describe('terrain hash (spec 07/MKT-40103)', () => {
  it('the first 20 values match the stored list', () => {
    const got = Array.from({ length: 20 }, (_, i) => Number(seeded(i).toFixed(6)))
    expect(got).toEqual(GOLDEN)
  })
  it('stays in [0, 1) and spreads out', () => {
    let sum = 0
    for (let i = 0; i < 2000; i++) {
      const v = seeded(i * 7 + 3)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
      sum += v
    }
    expect(sum / 2000).toBeGreaterThan(0.45)
    expect(sum / 2000).toBeLessThan(0.55)
  })
})

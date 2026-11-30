import { describe, expect, it } from 'vitest'
import { inPondKeepOut, mushroomSpots } from '../src/lib/three/terrain-spots'

// Same generator as LowPolyTerrain.seeded.
const seeded = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

describe('mushroomSpots', () => {
  it('never places a mushroom in the pond keep-out, for every tier count', () => {
    for (const count of [3, 5, 9]) {
      const spots = mushroomSpots(count, seeded)
      expect(spots.length).toBe(count)
      for (const s of spots) expect(inPondKeepOut(s.x, s.z)).toBe(false)
    }
  })
  it('the old ninth-tier mushroom near (-9.9, 7.9) is gone', () => {
    const spots = mushroomSpots(9, seeded)
    for (const s of spots) expect(Math.hypot(s.x + 10.5, s.z - 7.5)).toBeGreaterThan(4.6)
  })
})

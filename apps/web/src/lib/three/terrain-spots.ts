/**
 * Prop spots on the island (spec 07/MKT-40101). One keep-out test for the pond
 * and one placement routine for the glowing mushrooms, so a mushroom can no
 * longer stand in the water.
 */
export const POND_CENTER = { x: -10.5, z: 7.5 }
/** Half side of the square flowers and tufts already avoided. */
export const POND_KEEP_OUT = 5

export function inPondKeepOut(x: number, z: number): boolean {
  return Math.abs(x - POND_CENTER.x) < POND_KEEP_OUT && Math.abs(z - POND_CENTER.z) < POND_KEEP_OUT
}

/**
 * Up to `count` mushroom spots on the ring 7..18 units out, skipping the pond.
 * Tries three times as many candidates as spots, like the flowers do. The
 * first candidates are the old ones, so a spot that was already dry stays put.
 */
export function mushroomSpots(
  count: number,
  seeded: (n: number) => number,
): { x: number; z: number; scale: number }[] {
  const out: { x: number; z: number; scale: number }[] = []
  for (let i = 0; i < count * 3 && out.length < count; i++) {
    const a = seeded(i * 31 + 9) * Math.PI * 2
    const r = 7 + seeded(i * 13 + 4) * 11
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    if (inPondKeepOut(x, z)) continue
    out.push({ x, z, scale: 0.8 + seeded(i) * 0.9 })
  }
  return out
}

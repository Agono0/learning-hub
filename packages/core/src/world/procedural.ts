/**
 * Procedural low-poly 3D geometry definitions and palette configurations.
 *
 * Defines vertex layouts, color schemes, and transform hierarchies
 * used by the Three.js canvas renderer across Web, Desktop, and Android.
 */

export interface ColorPalette {
  grass1: number
  grass2: number
  dirt: number
  rock: number
  water: number
  bark: number
  wood: number
  leafGreen: number
  leafAutumn: number
  leafSakura: number
  leafCrystal: number
}

export const LOW_POLY_PALETTE: ColorPalette = {
  grass1: 0x48bb78,
  grass2: 0x38a169,
  dirt: 0x8d5b4c,
  rock: 0x718096,
  water: 0x4299e1,
  bark: 0x5a3d28,
  wood: 0x7b4b27,
  leafGreen: 0x2f855a,
  leafAutumn: 0xdd6b20,
  leafSakura: 0xf687b3,
  leafCrystal: 0x63b3ed,
}

export interface CharacterMeshSpec {
  id: string
  robeColor: number
  accentColor: number
  skinColor: number
  hairColor: number
  hatType?: string | null
  handType?: string | null
}

export function parseHexColor(colorStr: string, fallback: number): number {
  if (!colorStr) return fallback
  const clean = colorStr.replace('#', '')
  // Six hex digits only: parseInt alone reads "12zz" as 0x12 (spec 07/MKT-40202).
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback
  return parseInt(clean, 16)
}

/** Multiplies each channel of a 0xRRGGBB color, so a young tree reads a little darker. */
export function tintHex(color: number, multiplier: number): number {
  const m = Math.min(1, Math.max(0, multiplier))
  const ch = (shift: number) => Math.round(((color >> shift) & 255) * m)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

/** Foliage tints a reader can pick for planted trees. The empty one keeps each species' own color. */
export const TREE_TINTS = [
  { id: 'natural', label: 'Natural', hex: '' },
  { id: 'rose', label: 'Rose', hex: '#e8909c' },
  { id: 'gold', label: 'Gold', hex: '#e0b04a' },
  { id: 'teal', label: 'Teal', hex: '#4fb3a6' },
  { id: 'violet', label: 'Violet', hex: '#9a86d8' },
] as const

/** A saved tint if it is one of the list, else '' (natural). */
export function normalizeTreeTint(value: string | null | undefined): string {
  return TREE_TINTS.find((t) => t.hex === (value ?? ''))?.hex ?? ''
}

export interface TreeGrowthSpec {
  scale: number
  foliageScale: number
  trunkHeight: number
  colorMultiplier: number
}

/**
 * Calculates smooth interpolated tree growth stage for the 3D timer (progress 0..1).
 */
export function calculateTreeGrowth(progress: number): TreeGrowthSpec {
  const p = Math.max(0, Math.min(1, progress))

  // 0.0 -> 0.2: seedling sprouting from earth
  if (p < 0.2) {
    const t = p / 0.2
    return {
      scale: 0.2 + t * 0.2,
      foliageScale: 0.1 + t * 0.2,
      trunkHeight: 0.4 + t * 0.3,
      colorMultiplier: 0.7 + t * 0.2,
    }
  }

  // 0.2 -> 0.7: young tree growing branches
  if (p < 0.7) {
    const t = (p - 0.2) / 0.5
    return {
      scale: 0.4 + t * 0.4,
      foliageScale: 0.3 + t * 0.5,
      trunkHeight: 0.7 + t * 0.5,
      colorMultiplier: 0.9 + t * 0.1,
    }
  }

  // 0.7 -> 1.0: full bloom / mature canopy
  const t = (p - 0.7) / 0.3
  return {
    scale: 0.8 + t * 0.2,
    foliageScale: 0.8 + t * 0.2,
    trunkHeight: 1.2 + t * 0.1,
    colorMultiplier: 1.0,
  }
}

export interface HourglassSpec {
  topSandRatio: number
  bottomSandRatio: number
  particleRate: number
}

/**
 * Computes sand particle and pile ratios for the 3D Hourglass timer (progress 0..1).
 */
export function calculateHourglassProgress(progress: number): HourglassSpec {
  const p = Math.max(0, Math.min(1, progress))
  return {
    topSandRatio: Math.max(0, 1 - p),
    bottomSandRatio: Math.min(1, p),
    particleRate: p >= 1 ? 0 : 1,
  }
}

export interface DecorPlacement {
  x: number
  z: number
  /** Facing angle in radians, biased toward the island center. */
  rotationY: number
}

/**
 * Deterministically places a decor structure on the island ring.
 *
 * Same item id → same spot on every device (no storage needed): the angle comes
 * from a hash of the id, the radius from a secondary hash. Placements avoid the
 * central pedestal (r < 6) and the stepping-stone corridor (|x| < 2.5, z > 0),
 * and stay inside the grass radius (r ≤ 19).
 */
export function getDecorPlacement(itemId: string): DecorPlacement {
  // FNV-1a style double hash — stable across JS engines (int32 arithmetic only).
  let h1 = 0x811c9dc5 | 0
  let h2 = 0x9e3779b9 | 0
  for (let i = 0; i < itemId.length; i++) {
    h1 = Math.imul(h1 ^ itemId.charCodeAt(i), 16777619) | 0
    h2 = Math.imul(h2 + itemId.charCodeAt(i) * (i + 7), 2246822519) | 0
  }
  const angle = (((h1 % 360) + 360) % 360) / 360
  const radius = 8.5 + ((((h2 % 100) + 100) % 100) / 100) * 10 // 8.5 .. 18.5

  let x = Math.cos(angle * Math.PI * 2) * radius
  let z = Math.sin(angle * Math.PI * 2) * radius

  // Nudge out of the protected zones (deterministic spiral search).
  const protectedZone = (px: number, pz: number): boolean =>
    Math.sqrt(px * px + pz * pz) < 6 || (Math.abs(px) < 2.5 && pz > 0)
  for (let step = 0; step < 64 && protectedZone(x, z); step++) {
    const a = (angle + step * 0.11) * Math.PI * 2
    const r = Math.min(19, radius + step * 0.15)
    x = Math.cos(a) * r
    z = Math.sin(a) * r
  }

  // Face the island center (structures look inviting from the pedestal).
  const rotationY = Math.atan2(-x, -z)
  return {
    x: Math.round(x * 100) / 100,
    z: Math.round(z * 100) / 100,
    rotationY: Math.round(rotationY * 1000) / 1000,
  }
}

/** Minimum centre-to-centre distance between two decor structures (spec 07/MKT-40303). */
export const DECOR_MIN_GAP = 3.2

/**
 * Places a set of decor items so no two overlap. Each id keeps its own
 * deterministic spot unless another item already holds it; then it is rotated
 * around the island until it clears. Ids are resolved in sorted order, so the
 * result depends on the set of unlocked items and not on unlock order.
 */
export function getDecorPlacements(
  itemIds: string[],
  minGap = DECOR_MIN_GAP,
): Map<string, DecorPlacement> {
  const out = new Map<string, DecorPlacement>()
  const protectedZone = (px: number, pz: number): boolean =>
    Math.sqrt(px * px + pz * pz) < 6 || (Math.abs(px) < 2.5 && pz > 0)
  const clear = (x: number, z: number): boolean => {
    if (protectedZone(x, z)) return false
    for (const p of out.values()) {
      if (Math.hypot(p.x - x, p.z - z) < minGap) return false
    }
    return true
  }
  for (const id of [...new Set(itemIds)].sort()) {
    const base = getDecorPlacement(id)
    let chosen = base
    if (!clear(base.x, base.z)) {
      const r = Math.hypot(base.x, base.z)
      const a0 = Math.atan2(base.z, base.x)
      for (let step = 1; step <= 40; step++) {
        const a = a0 + step * 0.3
        // Alternate between the ring radius and a slightly wider/narrower one.
        const rr = Math.min(19, Math.max(8.5, r + ((step % 3) - 1) * 1.5))
        const x = Math.round(Math.cos(a) * rr * 100) / 100
        const z = Math.round(Math.sin(a) * rr * 100) / 100
        if (clear(x, z)) {
          chosen = { x, z, rotationY: Math.round(Math.atan2(-x, -z) * 1000) / 1000 }
          break
        }
      }
    }
    out.set(id, chosen)
  }
  return out
}

/**
 * Where the `index`th planted tree stands when the caller gives no position
 * (spec 07/MKT-39403): a golden angle spiral, radius 4 + sqrt(index) * 2.5, kept
 * inside the grass radius. The index is the count of ALL plots, so tree 51 and
 * on no longer share the 50th tree's spot.
 */
export function plotSpiralPosition(index: number): { x: number; z: number } {
  const want = Math.max(0, Math.floor(index))
  let allowed = 0
  for (let k = 0; k < want + 200; k++) {
    const p = rawSpiral(k)
    if (inPlotKeepOut(p.x, p.z)) continue
    if (allowed === want) return p
    allowed++
  }
  return rawSpiral(want)
}

function rawSpiral(i: number): { x: number; z: number } {
  const angle = (i * 137.5 * Math.PI) / 180
  const radius = Math.min(18.5, 4 + Math.sqrt(i) * 2.5)
  return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius }
}

/**
 * Places a tree must not stand (spec 07/MKT-40204): the pond square and the two lantern
 * posts. Keep in step with `terrain-spots.ts` (pond) and the posts in LowPolyTerrain.
 */
export const PLOT_KEEP_OUT = {
  pond: { x: -10.5, z: 7.5, half: 5 },
  posts: [
    { x: -3.4, z: 8.6, radius: 1.5 },
    { x: 6.2, z: -7.4, radius: 1.5 },
  ],
} as const

export function inPlotKeepOut(x: number, z: number): boolean {
  const { pond, posts } = PLOT_KEEP_OUT
  if (Math.abs(x - pond.x) < pond.half && Math.abs(z - pond.z) < pond.half) return true
  return posts.some((p) => Math.hypot(x - p.x, z - p.z) < p.radius)
}

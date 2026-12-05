/**
 * The world's three quality profiles and what a live change between them must
 * rebuild (spec 07/395). Pure, so a unit test can pin the table and the diff
 * without a WebGL context.
 */

export type WorldQuality = 'high' | 'medium' | 'low'

export interface QualityProfile {
  pixelRatio: number
  shadowMapSize: number
  bloom: boolean
  clouds: number
  fireflies: number
}

export const QUALITY_PROFILES: Record<WorldQuality, QualityProfile> = {
  high: { pixelRatio: 2, shadowMapSize: 2048, bloom: true, clouds: 7, fireflies: 44 },
  medium: { pixelRatio: 1.5, shadowMapSize: 1024, bloom: false, clouds: 4, fireflies: 24 },
  low: { pixelRatio: 1, shadowMapSize: 512, bloom: false, clouds: 2, fireflies: 0 },
}

export interface QualityChange {
  /** Cloud or firefly counts differ, so the atmosphere is rebuilt. */
  rebuildAtmosphere: boolean
  /** The post-processing composer must be created. */
  enableBloom: boolean
  /** The post-processing composer must be disposed. */
  disableBloom: boolean
  castShadow: boolean
}

/** What moving from one quality to another changes in the open scene. */
export function diffQuality(from: WorldQuality, to: WorldQuality): QualityChange {
  const a = QUALITY_PROFILES[from]
  const b = QUALITY_PROFILES[to]
  return {
    rebuildAtmosphere: a.clouds !== b.clouds || a.fireflies !== b.fireflies,
    enableBloom: !a.bloom && b.bloom,
    disableBloom: a.bloom && !b.bloom,
    castShadow: to !== 'low',
  }
}

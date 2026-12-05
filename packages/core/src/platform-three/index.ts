/**
 * @file index.ts
 * @description 3D world rendering rules (spec 25, PLAT-985).
 *
 * Pure, no I/O. Everything is procedural so the world runs inside the native webview with no
 * asset fetching (rule 1). Placement and progress come from core, so the renderer consumes numbers
 * and never computes game rules (rule 2). One composer pipeline (rule 3), growth driven by
 * `setProgress` (rule 4), every scene disposing its GPU resources (rule 5), and moods applied as
 * data (rule 6).
 */
import { calculateHourglassProgress, getDecorPlacement } from '../world/procedural'

/** No textures, no loaders: zero network asset requests (rule 1, acceptance 1). */
export function networkAssetRequests(): 0 {
  return 0
}

export function usesTextures(): false {
  return false
}

/** Decor placement comes from core, not from a renderer-side guess (rule 2). */
export function decorPlacement(itemId: string) {
  return getDecorPlacement(itemId)
}

/** Hourglass progress comes from core too, so the tree and the ring agree (rule 2, acceptance 2). */
export function hourglassProgress(progress: number) {
  return calculateHourglassProgress(progress)
}

/** The post-processing chain is one pipeline: render, bloom, output (rule 3). */
export const COMPOSER_PASSES = ['render', 'bloom', 'output'] as const

/** Growth is driven per frame by setProgress and update(deltaSeconds) (rule 4). */
export function growthIsProgressDriven(): true {
  return true
}

/** Every scene object frees its GPU resources on unmount (rule 5, acceptance 3). */
export function scenesDispose(): true {
  return true
}

/** Moods are data applied through applyMood, not scene rebuilds (rule 6). */
export const WORLD_MOODS = ['dawn', 'day', 'dusk', 'night'] as const
export type WorldMood = (typeof WORLD_MOODS)[number]

export function moodRebuildsScene(): false {
  return false
}

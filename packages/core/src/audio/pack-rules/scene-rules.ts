/**
 * Motion rules for a scene pack (spec 08 file 35, AMB-3302). Three moving
 * layers, thirty frames, a chosen still frame, contrast, no activity binding,
 * an 8 MB cap and a frame budget measured twice.
 */

/** Rule 1: the moving layer ceiling. */
export const SCENE_MAX_MOVING_LAYERS = 3

/** Rule 2: the design frame rate cap. */
export const SCENE_MAX_FPS = 30

/** Rule 4: the contrast the clock needs over the scene. */
export const SCENE_CLOCK_CONTRAST = 4.5

/** Rule 6: the asset cap for a scene. */
export const SCENE_ASSET_CAP_MB = 8

export interface SceneCheck {
  movingLayers: number
  fps: number
  usesFlashOrStrobe: boolean
  stillFrameChosen: boolean
  brightestContrast: number
  darkestContrast: number
  animatesWithActivity: boolean
  sizeMb: number
  frameBudgetMissesInReview: number
}

/** Rules 1 to 7: every scene check, each named. */
export function sceneFailures(check: SceneCheck): string[] {
  const failures: string[] = []
  if (check.movingLayers > SCENE_MAX_MOVING_LAYERS) failures.push('more than three moving layers')
  if (check.fps > SCENE_MAX_FPS) failures.push('frame rate over 30')
  if (check.usesFlashOrStrobe) failures.push('flash or strobe')
  if (!check.stillFrameChosen) failures.push('still frame not chosen by the author')
  if (
    check.brightestContrast < SCENE_CLOCK_CONTRAST ||
    check.darkestContrast < SCENE_CLOCK_CONTRAST
  ) {
    failures.push('clock contrast below 4.5')
  }
  if (check.animatesWithActivity) failures.push('motion bound to activity')
  if (check.sizeMb > SCENE_ASSET_CAP_MB)
    failures.push(`assets are ${check.sizeMb} MB, over the 8 MB cap`)
  if (check.frameBudgetMissesInReview >= 2) failures.push('frame budget missed twice in review')
  return failures
}

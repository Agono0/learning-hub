/**
 * The immersive scene on the Focus Time page (spec 08 file 46, AMB-046; spec 08 file 01,
 * AMB-002 and AMB-013).
 *
 * The scene plays behind the Focus Time page only while a block runs, and only when the
 * person has left it on. The page decides nothing about the scene itself: this rule answers
 * two questions, whether the scene shows on the page now and whether it moves. Reduced motion
 * turns movement off, so the scene shows as a still picture (AMB-013: a static texture under
 * reduced motion). The scene's own screen keeps its rules; nothing here plays audio.
 */

/** Why the scene shows or does not show on the page. */
export type ImmersiveSceneReason =
  /** The person turned the scene off on this device. */
  | 'off'
  /** No block is running, so nothing plays. */
  | 'idle'
  /** No installed scene is available to play. */
  | 'no-scene'
  /** A block is running and the scene plays. */
  | 'playing'

export interface ImmersiveSceneFacts {
  /** The device setting `focus.scene.immersive`. */
  enabled: boolean
  /** A focus block is running on the page (the session is not null). */
  running: boolean
  /** The scene the page would play exists in the installed list. */
  hasScene: boolean
  /** The operating system's reduced-motion preference is on. */
  reducedMotion: boolean
}

export interface ImmersiveScenePlan {
  show: boolean
  /** `still` shows the scene's frame without movement (reduced motion). */
  motion: 'moving' | 'still'
  reason: ImmersiveSceneReason
}

/** The setting's default: on, so a block plays its scene unless the person turns it off. */
export const IMMERSIVE_SCENE_DEFAULT = true

/**
 * Decide what the Focus Time page shows of the immersive scene. The first rule that applies
 * wins, in this order: off, no scene, idle, then playing. A reduced-motion preference never
 * hides the scene; it only stills it.
 */
export function immersiveScenePlan(facts: ImmersiveSceneFacts): ImmersiveScenePlan {
  if (!facts.enabled) return { show: false, motion: 'still', reason: 'off' }
  if (!facts.hasScene) return { show: false, motion: 'still', reason: 'no-scene' }
  if (!facts.running) return { show: false, motion: 'still', reason: 'idle' }
  return { show: true, motion: facts.reducedMotion ? 'still' : 'moving', reason: 'playing' }
}

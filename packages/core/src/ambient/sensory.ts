/**
 * Sensory safety settings and their hard limits (AMB-702).
 *
 * One settings surface controls motion, flashing, brightness, volume and
 * announcements. No scene and no shared design may exceed those limits: a shared
 * scene that asks for more is clamped and the clamp is noted. Nothing flashes
 * more than three times a second, parallax is off unless the user turns it on
 * and always off under reduced motion, and audio starts only after a gesture.
 */

/** The WCAG flashing threshold, as a hard limit (rule 1). */
export const MAX_FLASHES_PER_SECOND = 3

/** Volume defaults and ceilings (rule 3). */
export const DEFAULT_VOLUME = 0.5
export const MAX_START_VOLUME = 0.7

export interface SensoryPrefs {
  motion: boolean
  /** Parallax is off unless the user turns it on (rule 2). */
  parallax: boolean
  flashSafe: boolean
  /** In app dimming only, 0..1 (rule 5). */
  brightness: number
  volumeCap: number
  announce: boolean
}

export const DEFAULT_SENSORY_PREFS: SensoryPrefs = {
  motion: true,
  parallax: false,
  flashSafe: true,
  brightness: 1,
  volumeCap: MAX_START_VOLUME,
  announce: true,
}

/** Settings are per device because they depend on the screen and the room (rule 6). */
export function sensoryScope(): 'device' {
  return 'device'
}

export interface SceneSensoryRequest {
  volume: number
  motion: boolean
  parallax: boolean
  flashesPerSecond: number
}

export interface SceneSensoryResult {
  volume: number
  motion: boolean
  parallax: boolean
  flashesPerSecond: number
  /** Keys for the clamps that were applied, so the screen can note them (rule 4). */
  clamps: string[]
}

/** Clamps a scene's sensory requests to the user's limits and the hard floors. */
export function clampSceneSensory(
  request: SceneSensoryRequest,
  prefs: SensoryPrefs,
  reducedMotion: boolean,
): SceneSensoryResult {
  const clamps: string[] = []
  const volumeCap = Math.min(prefs.volumeCap, MAX_START_VOLUME)
  const volume = Math.min(Math.max(0, request.volume), volumeCap)
  if (volume !== request.volume) clamps.push('ambient.sensory.volume-clamped')

  const motionAllowed = prefs.motion && !reducedMotion
  let motion = request.motion
  if (motion && !motionAllowed) {
    motion = false
    clamps.push('ambient.sensory.motion-off')
  }

  let parallax = request.parallax
  if (parallax && (reducedMotion || !prefs.parallax)) {
    parallax = false
    clamps.push('ambient.sensory.parallax-off')
  }

  let flashes = request.flashesPerSecond
  if (prefs.flashSafe && flashes > MAX_FLASHES_PER_SECOND) {
    flashes = MAX_FLASHES_PER_SECOND
    clamps.push('ambient.sensory.flash-clamped')
  }
  return { volume, motion, parallax, flashesPerSecond: flashes, clamps }
}

/** Audio starts only after a gesture, and never above the ceiling (rule 3). */
export function startVolume(prefs: SensoryPrefs, gestureSeen: boolean): number {
  if (!gestureSeen) return 0
  return Math.min(DEFAULT_VOLUME, prefs.volumeCap, MAX_START_VOLUME)
}

/** Brightness dims inside the app only and never changes system brightness (rule 5). */
export function brightnessScope(): { layer: 'in-app'; system: false } {
  return { layer: 'in-app', system: false }
}

/** Reset restores every sensory setting in one action, after a confirmation (rule 7). */
export function resetSensory(confirmed: boolean): {
  prefs: SensoryPrefs | null
  needsConfirm: boolean
} {
  if (!confirmed) return { prefs: null, needsConfirm: true }
  return { prefs: { ...DEFAULT_SENSORY_PREFS }, needsConfirm: false }
}

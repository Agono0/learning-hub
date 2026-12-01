/**
 * Battery, thermal and background quality behavior (AMB-601).
 *
 * The immersive screen reduces work when the battery is low, the device is warm
 * or the tab is hidden, and says so once instead of changing the experience
 * quietly. Below 20 percent the scene stops particle overlays and caps animation
 * at 15 fps; below 10 percent it shows the static poster only. A hidden tab
 * pauses the render loop. A pin holds full quality until the session ends, and
 * the battery level is never stored or sent anywhere.
 */

export const QUALITY_EVENT_REDUCED = 'ambient.quality.reduced' as const
export const QUALITY_EVENT_PINNED = 'ambient.quality.pinned' as const

/** Battery thresholds (rule 1). */
export const BATTERY_SAVER_PERCENT = 20
export const BATTERY_POSTER_PERCENT = 10
export const SAVER_FRAME_CAP = 15

export type QualityLevel = 'full' | 'saver' | 'poster'

export interface QualityRequest {
  /** Null when the platform exposes no battery level (rule 2). */
  batteryPercent: number | null
  /** True when the tab or window is hidden. */
  hidden: boolean
  /** Platform thermal pressure, when reported (rule 3). */
  thermalPressure?: 'nominal' | 'fair' | 'serious' | 'critical' | null
  /** The system or user reduced-motion preference. */
  reducedMotion: boolean
  /** True while a session pin holds full quality (rule 6). */
  pinned: boolean
}

export interface QualityPlan {
  level: QualityLevel
  frameCap: number | null
  particles: boolean
  renderLoop: boolean
  /** One-time chip explaining what changed, or null when nothing did. */
  chipKey: string | null
  /** A reduction caused by battery or thermal pressure, with its reason. */
  reason: 'battery' | 'thermal' | 'hidden' | 'heuristic' | null
  events: string[]
}

/** The quality the screen should run at right now. */
export function qualityPlan(req: QualityRequest): QualityPlan {
  if (req.pinned) {
    return {
      level: 'full',
      frameCap: null,
      particles: true,
      renderLoop: !req.hidden,
      chipKey: null,
      reason: null,
      events: [QUALITY_EVENT_PINNED],
    }
  }

  const thermal = req.thermalPressure === 'serious' || req.thermalPressure === 'critical'
  const battery = req.batteryPercent
  const lowBattery = battery !== null && battery < BATTERY_SAVER_PERCENT
  const criticalBattery = battery !== null && battery < BATTERY_POSTER_PERCENT

  if (criticalBattery) {
    return {
      level: 'poster',
      frameCap: 0,
      particles: false,
      renderLoop: false,
      chipKey: 'ambient.quality.poster',
      reason: 'battery',
      events: [QUALITY_EVENT_REDUCED],
    }
  }
  if (lowBattery || thermal) {
    return {
      level: 'saver',
      frameCap: SAVER_FRAME_CAP,
      particles: false,
      renderLoop: !req.hidden,
      chipKey: 'ambient.quality.saver',
      reason: lowBattery ? 'battery' : 'thermal',
      events: [QUALITY_EVENT_REDUCED],
    }
  }
  if (req.hidden) {
    return {
      level: 'full',
      frameCap: null,
      particles: true,
      renderLoop: false,
      chipKey: null,
      reason: 'hidden',
      events: [],
    }
  }
  if (battery === null && req.reducedMotion) {
    return {
      level: 'saver',
      frameCap: SAVER_FRAME_CAP,
      particles: false,
      renderLoop: true,
      chipKey: 'ambient.quality.heuristic',
      reason: 'heuristic',
      events: [QUALITY_EVENT_REDUCED],
    }
  }
  return {
    level: 'full',
    frameCap: null,
    particles: true,
    renderLoop: true,
    chipKey: null,
    reason: null,
    events: [],
  }
}

/** The pin expires with the session (rule 6). */
export function pinActive(
  pinnedSessionId: string | null,
  runningSessionId: string | null,
): boolean {
  return pinnedSessionId !== null && pinnedSessionId === runningSessionId
}

/** Battery state is never stored beyond the session and never sent (rule 7). */
export function batteryPersistence(): { stored: false; transmitted: false } {
  return { stored: false, transmitted: false }
}

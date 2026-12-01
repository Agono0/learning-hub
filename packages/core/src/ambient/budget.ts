/**
 * The frame budget for overlays and generated backgrounds (spec 08 AMB-602).
 * Pure rules over a device class, a viewport and measured frame times: the caps,
 * when a downgrade is earned, and when the app gives up and shows the static
 * poster.
 *
 * Frame times are measured locally and nothing here returns anything to send
 * anywhere (rule 7). A downgrade needs sustained slow frames, not one spike
 * (rule 2), and three downgrades in a session end the measuring (rule 5).
 */

export type DeviceClass = 'desktop' | 'phone'

export interface Caps {
  fps: number
  particles: number
}

/** Rule 1: the caps a mid range phone and a desktop each get. */
export const CAPS: Record<DeviceClass, Caps> = {
  desktop: { fps: 30, particles: 800 },
  phone: { fps: 15, particles: 300 },
}

/** Rule 3: generated backgrounds never run above this, whichever device they are on. */
export const BACKGROUND_MAX_FPS = 30

/** Rule 2: a frame slower than this counts toward a downgrade. */
export const SLOW_FRAME_MS = 22
/** Rule 2: the slowness has to last this long before the count is halved. */
export const SLOW_WINDOW_MS = 2000

/** Rule 5: after this many downgrades the app shows the static poster and stops measuring. */
export const MAX_DOWNGRADES = 3

/** Rule 4: two animated layers together may not cover more than this share of the screen. */
export const SCREEN_SHARE_LIMIT = 0.2

/** Rule 6: reduced motion shows a static texture at low opacity. */
export const REDUCED_MOTION_OPACITY = 0.15

/** The viewport the particle cap was measured on, in CSS pixels. */
export const REFERENCE_VIEWPORT = { width: 375, height: 812 }

export interface BudgetState {
  device: DeviceClass
  width: number
  height: number
  /** Rule 2: how many times the particle count has been halved this session. */
  downgrades: number
  /** Rule 5: true once the app has given up on animation for the session. */
  staticPoster: boolean
  /** Rule 5: measuring stops with the static poster. */
  measuring: boolean
  /** Rule 2: when the current run of slow frames started, or null when frames are fine. */
  slowSinceMs: number | null
}

export function initialBudget(device: DeviceClass, width: number, height: number): BudgetState {
  return {
    device,
    width: Math.max(0, width),
    height: Math.max(0, height),
    downgrades: 0,
    staticPoster: false,
    measuring: true,
    slowSinceMs: null,
  }
}

/** Rules 1 and 2: the cap for the device, scaled by viewport area and halved per downgrade. */
export function particleBudget(state: BudgetState): number {
  // Rule 5: the static poster draws nothing, so the particle budget is zero with it.
  if (state.staticPoster || !state.measuring) return 0
  const cap = CAPS[state.device].particles
  const area = state.width * state.height
  const reference = REFERENCE_VIEWPORT.width * REFERENCE_VIEWPORT.height
  const scaled = area > 0 ? Math.round(cap * Math.min(1, area / reference)) : 0
  return Math.floor(scaled / 2 ** state.downgrades)
}

export interface FrameObservation {
  state: BudgetState
  /** True on the frame that earned a downgrade. */
  downgraded: boolean
}

/**
 * Rule 2: slow frames only count while they last, and one downgrade is earned per
 * sustained run. Rule 5: the third downgrade ends measuring and shows the poster.
 */
export function observeFrame(state: BudgetState, frameMs: number, atMs: number): FrameObservation {
  if (state.staticPoster || !state.measuring) return { state, downgraded: false }
  if (frameMs <= SLOW_FRAME_MS) {
    return { state: { ...state, slowSinceMs: null }, downgraded: false }
  }
  const slowSinceMs = state.slowSinceMs ?? atMs
  if (atMs - slowSinceMs < SLOW_WINDOW_MS) {
    return { state: { ...state, slowSinceMs }, downgraded: false }
  }
  const downgrades = state.downgrades + 1
  const staticPoster = downgrades >= MAX_DOWNGRADES
  return {
    state: {
      ...state,
      downgrades,
      staticPoster,
      measuring: !staticPoster,
      slowSinceMs: null,
    },
    downgraded: true,
  }
}

/** Rule 1: the fps the overlay may run at, and zero once the poster is showing. */
export function overlayFps(state: BudgetState): number {
  return state.staticPoster ? 0 : CAPS[state.device].fps
}

/** Rule 3: generated backgrounds are capped on every device, and stop with the poster. */
export function backgroundFps(state: BudgetState): number {
  return state.staticPoster ? 0 : Math.min(BACKGROUND_MAX_FPS, CAPS[state.device].fps)
}

export type LayerMode = 'animated' | 'static'

export interface LayerDecision {
  overlay: LayerMode
  background: LayerMode
  /** Rule 6: set when reduced motion replaced the animation with a texture. */
  opacity?: number
  /** Rule 4: true when the background gave way to the overlay. */
  backgroundYielded: boolean
}

/**
 * Rule 4: two animated layers never cover more than a fifth of the screen together;
 * the overlay wins and the background goes static. Rule 6: reduced motion makes both
 * static at low opacity.
 */
export function layerDecision(input: {
  overlayShare: number
  backgroundShare: number
  reducedMotion: boolean
}): LayerDecision {
  if (input.reducedMotion) {
    return {
      overlay: 'static',
      background: 'static',
      opacity: REDUCED_MOTION_OPACITY,
      backgroundYielded: true,
    }
  }
  const together = input.overlayShare + input.backgroundShare
  if (together > SCREEN_SHARE_LIMIT) {
    return { overlay: 'animated', background: 'static', backgroundYielded: true }
  }
  return { overlay: 'animated', background: 'animated', backgroundYielded: false }
}

/** What the details sheet lists: the caps actually in force right now. */
export interface BudgetSummary {
  fps: number
  backgroundFps: number
  particles: number
  static: boolean
  downgrades: number
}

export function summariseBudget(state: BudgetState): BudgetSummary {
  return {
    fps: overlayFps(state),
    backgroundFps: backgroundFps(state),
    particles: state.staticPoster ? 0 : particleBudget(state),
    static: state.staticPoster,
    downgrades: state.downgrades,
  }
}

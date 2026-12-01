/**
 * Scene motion budget (spec 08 file 28, AMB-2800). Pure rules: how many
 * layers may move, what frame time is allowed, and when a scene drops to a
 * still frame. The renderer reads these; nothing here touches a canvas.
 */

/** Rule 1: at most three layers move at once. */
export const MAX_MOVING_LAYERS = 3

/** Rule 2: the frame time target on the reference device. */
export const FRAME_BUDGET_MS = 16

/** Rule 2: how long a scene may miss the budget before it goes still. */
export const SUSTAINED_MISS_MS = 3_000

/** Rule 7: no continuous motion is designed above this rate. */
export const MAX_CONTINUOUS_FPS = 30

/** Rule 7: a transition may run faster than continuous motion, never beyond this. */
export const MAX_TRANSITION_FPS = 60

/** Rule 5: rate the scene drops to when the device reports low battery. */
export const LOW_BATTERY_FPS = 15

/** Rule 3: motion is painted on a canvas or with transforms, never layout. */
export type PaintKind = 'canvas' | 'transform' | 'layout'

export interface SceneLayer {
  id: string
  moving: boolean
  paint: PaintKind
}

export interface LayerBudget {
  /** The layers that may keep moving, in manifest order. */
  moving: SceneLayer[]
  /** Ids of moving layers dropped to the still frame. */
  dropped: string[]
}

/** Rule 1: a scene declaring more than three moving layers is reduced at load. */
export function reduceLayers(layers: SceneLayer[]): LayerBudget {
  const moving = layers.filter((l) => l.moving)
  const kept = moving.slice(0, MAX_MOVING_LAYERS)
  const dropped = moving.slice(MAX_MOVING_LAYERS).map((l) => l.id)
  return { moving: kept, dropped }
}

export interface SceneManifestMotion {
  movingLayers: number
  frameBudgetMs: number
}

/** Rule 6: the manifest states layer count and frame budget so a reviewer can check. */
export function manifestErrors(manifest: SceneManifestMotion): string[] {
  const errors: string[] = []
  if (manifest.movingLayers < 0 || manifest.movingLayers > MAX_MOVING_LAYERS) {
    errors.push(`moving layers must be 0 to ${MAX_MOVING_LAYERS}`)
  }
  if (manifest.frameBudgetMs <= 0 || manifest.frameBudgetMs > FRAME_BUDGET_MS) {
    errors.push(`frame budget must be above 0 and at most ${FRAME_BUDGET_MS} ms`)
  }
  return errors
}

/**
 * Rule 2: only sustained misses go still. A single slow frame is tolerated;
 * a run of consecutive misses that adds up to SUSTAINED_MISS_MS is not.
 */
export function frameVerdict(
  samples: number[],
  budgetMs: number = FRAME_BUDGET_MS,
): 'ok' | 'still' {
  let run = 0
  for (const ms of samples) {
    if (ms > budgetMs) {
      run += ms
      if (run >= SUSTAINED_MISS_MS) return 'still'
    } else {
      run = 0
    }
  }
  return 'ok'
}

/** Rule 7: continuous motion is capped by design. */
export function continuousFpsAllowed(fps: number): boolean {
  return fps > 0 && fps <= MAX_CONTINUOUS_FPS
}

/** Rule 7: a transition may exceed the continuous cap, up to the transition cap. */
export function transitionFpsAllowed(fps: number): boolean {
  return fps > 0 && fps <= MAX_TRANSITION_FPS
}

/** Rule 4: a scene pauses while the tab or window is hidden. */
export function visibilityChange(hidden: boolean): 'pause' | 'resume' {
  return hidden ? 'pause' : 'resume'
}

/** Rule 5: a scene lowers its own rate on a low battery device. */
export function frameRateFor(device: { lowBattery: boolean }): number {
  return device.lowBattery ? LOW_BATTERY_FPS : MAX_CONTINUOUS_FPS
}

/** Rule 3: paint kinds a moving layer may use. */
export function paintAllowed(kind: PaintKind): boolean {
  return kind === 'canvas' || kind === 'transform'
}

/**
 * Keeping the screen on while reading (spec 18/42 PTN-008).
 *
 * A page that dims mid-paragraph is an interruption, so the reader can ask to keep the screen on, and only
 * while the reader is in front of them: leaving releases it, low power mode overrides it, and thirty minutes
 * without a touch releases it too, because a screen left on in a bag is a battery spent for nothing.
 */

export interface KeepAwakeContext {
  /** The stored preference; off unless asked for. */
  enabled?: boolean
  /** True while the reader is on screen and in front of the reader. */
  foreground?: boolean
  lowPowerMode?: boolean
  /** Milliseconds since the last touch or key. */
  idleMs?: number
}

/** Thirty minutes without a touch releases the wake lock (PTN-008 rule 5). */
export const KEEP_AWAKE_IDLE_LIMIT_MS = 30 * 60 * 1000

/** Whether the wake lock should be held right now. */
export function keepAwakeActive(ctx: KeepAwakeContext = {}): boolean {
  if (ctx.enabled !== true) return false
  if (ctx.foreground === false) return false
  if (ctx.lowPowerMode === true) return false
  const idle = ctx.idleMs ?? 0
  if (idle >= KEEP_AWAKE_IDLE_LIMIT_MS) return false
  return true
}

/**
 * The state to show beside the switch, so the reader is never guessing why the screen dims: asked for and
 * held, asked for but overridden, or off.
 */
export type KeepAwakeState =
  'off' | 'held' | 'released-low-power' | 'released-idle' | 'released-away'

export function keepAwakeState(ctx: KeepAwakeContext = {}): KeepAwakeState {
  if (ctx.enabled !== true) return 'off'
  if (ctx.foreground === false) return 'released-away'
  if (ctx.lowPowerMode === true) return 'released-low-power'
  if ((ctx.idleMs ?? 0) >= KEEP_AWAKE_IDLE_LIMIT_MS) return 'released-idle'
  return 'held'
}

/** The catalog key for the state, so the reason is written out and not only implied. */
export function keepAwakeStateKey(state: KeepAwakeState): string {
  return `l6.reader.keepAwake.${state}`
}

/** The values the state's message names (the idle limit, in minutes), or none. */
export function keepAwakeStateParams(state: KeepAwakeState): { minutes: number } | undefined {
  return state === 'released-idle' ? { minutes: KEEP_AWAKE_IDLE_LIMIT_MS / 60_000 } : undefined
}

/** The battery note shown under the switch. */
export const KEEP_AWAKE_BATTERY_NOTE_KEY = 'l6.reader.keepAwake.battery'

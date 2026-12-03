/**
 * @file haptics.ts
 * @description Haptics and sound rules (spec 25, PLAT-213).
 *
 * Pure, no I/O. Haptics fire only for successful pairing, sync completion and destructive
 * confirmations; never for navigation or scrolling (rule 1, proposal set). Every haptic is a
 * single light intensity, no custom patterns in v1 (rule 2). Sounds respect the device mute
 * switch; nothing plays while muted (rule 3). A settings toggle disables all haptics; default on,
 * with a fallback on an invalid stored value (rule 4).
 */

export type HapticEvent =
  | 'pairing-success'
  | 'sync-complete'
  | 'destructive-confirm'
  | 'navigation'
  | 'scrolling'
  | 'toggle'
  | 'error'

export const HAPTIC_EVENTS: readonly HapticEvent[] = [
  'pairing-success',
  'sync-complete',
  'destructive-confirm',
]

export function isHapticEvent(event: HapticEvent): boolean {
  return HAPTIC_EVENTS.includes(event)
}

/** The only haptic intensity in v1 (rule 2). */
export function hapticIntensity(): 'light' {
  return 'light'
}

/**
 * Whether a haptic fires: the event qualifies and the toggle is on. An invalid stored toggle
 * falls back to the default, on (rule 4).
 */
export function hapticsEnabled(stored: unknown): boolean {
  return typeof stored === 'boolean' ? stored : true
}

export function shouldFireHaptic(event: HapticEvent, storedToggle: unknown): boolean {
  return isHapticEvent(event) && hapticsEnabled(storedToggle)
}

/** Whether an app sound plays: never while the device is muted (rule 3). */
export function shouldPlaySound(deviceMuted: boolean): boolean {
  return !deviceMuted
}

/**
 * Lock state across devices (AMB-1306).
 *
 * A lock belongs to the device that started it. Other devices show a read only
 * banner naming that device and its remaining time, with no exit control,
 * because a stolen or borrowed device must not be unlocked from elsewhere.
 * Starting a session on a second device asks once whether to end the first
 * device's session, defaults to keeping both, and the two sessions never merge
 * their elapsed time.
 */

export const DEVICE_BANNER_KEY = 'ambient.lock.other-device'
export const SECOND_DEVICE_QUESTION_KEY = 'ambient.lock.second-device'

/** How long another device may take to clear its banner (rule 6). */
export const DEVICE_CLEAR_WITHIN_MS = 5_000

export interface DeviceLockState {
  /** The device that owns the running lock. */
  deviceId: string
  /** The user's own label for that device, never a hardware identifier (rule 4). */
  deviceLabel: string
  remainingMs: number
  /** The end time, kept across a reconnect (rule 5). */
  endsAtMs: number
}

export interface DeviceBanner {
  show: boolean
  messageKey: string
  deviceLabel: string | null
  remainingMs: number
  /** No exit control on a device that does not own the lock (rule 1). */
  exitControl: false
}

/** What a device that does not own the lock shows. */
export function deviceBanner(state: DeviceLockState | null, thisDeviceId: string): DeviceBanner {
  if (state === null || state.deviceId === thisDeviceId) {
    return {
      show: false,
      messageKey: DEVICE_BANNER_KEY,
      deviceLabel: null,
      remainingMs: 0,
      exitControl: false,
    }
  }
  return {
    show: true,
    messageKey: DEVICE_BANNER_KEY,
    deviceLabel: state.deviceLabel,
    remainingMs: Math.max(0, state.remainingMs),
    exitControl: false,
  }
}

/** Starting a session on a second device asks once and defaults to keeping both (rule 2). */
export function secondDeviceStart(otherDeviceRunning: boolean): {
  ask: boolean
  messageKey: string | null
  defaultChoice: 'keep-both'
} {
  return {
    ask: otherDeviceRunning,
    messageKey: otherDeviceRunning ? SECOND_DEVICE_QUESTION_KEY : null,
    defaultChoice: 'keep-both',
  }
}

/** Two sessions never merge their elapsed time (rule 3). */
export function sessionsMergeElapsed(): false {
  return false
}

/** A reconnect keeps the end time instead of restarting the timer (rule 5). */
export function reconnectKeepsEndTime(
  endsAtMs: number,
  nowMs: number,
): {
  endsAtMs: number
  remainingMs: number
} {
  return { endsAtMs, remainingMs: Math.max(0, endsAtMs - nowMs) }
}

/** There is no remote exit: only the owning device can end a lock (rule 7). */
export function remoteExitAllowed(ownerDeviceId: string, fromDeviceId: string): boolean {
  return ownerDeviceId === fromDeviceId
}

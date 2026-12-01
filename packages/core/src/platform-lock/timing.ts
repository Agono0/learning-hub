/**
 * @file timing.ts
 * @description Lock timing: idle timeout, timing options, real input and grace periods (spec 25,
 * PLAT-220, PLAT-221 rule 4, PLAT-746).
 *
 * Pure, no I/O. The platform layer observes input and app state and hands timestamps here.
 */

/** Default desktop idle timeout in minutes (PLAT-220 rule 2, proposal). */
export const DEFAULT_IDLE_TIMEOUT_MINUTES = 10
/** Configurable idle bounds in minutes (PLAT-220 rule 2, proposal). */
export const MIN_IDLE_TIMEOUT_MINUTES = 1
export const MAX_IDLE_TIMEOUT_MINUTES = 60

/** Lock-after-backgrounding options in milliseconds; `0` means immediately (PLAT-746 rule 1). */
export const LOCK_TIMING_OPTIONS_MS = [0, 60_000, 300_000] as const

/** Clamp a requested idle timeout into the allowed range (PLAT-220 rule 2). */
export function normalizeIdleTimeout(minutes: number | null | undefined): number {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes)) return DEFAULT_IDLE_TIMEOUT_MINUTES
  return Math.min(MAX_IDLE_TIMEOUT_MINUTES, Math.max(MIN_IDLE_TIMEOUT_MINUTES, Math.round(minutes)))
}

/** Snap a requested background lock delay to the nearest offered option (PLAT-746 rule 1). */
export function normalizeLockTiming(ms: number | null | undefined): number {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return 0
  let best: number = LOCK_TIMING_OPTIONS_MS[0]
  for (const option of LOCK_TIMING_OPTIONS_MS) {
    if (Math.abs(option - ms) < Math.abs(best - ms)) best = option
  }
  return best
}

/**
 * Input kinds that reset the idle timer (PLAT-220 rule 2). Background events such as sync,
 * notifications or media keys never reset it.
 */
export type InputKind =
  'key' | 'pointer' | 'touch' | 'scroll' | 'gamepad' | 'sync' | 'notification' | 'media' | 'timer'

export function isRealInput(kind: InputKind): boolean {
  return kind === 'key' || kind === 'pointer' || kind === 'touch' || kind === 'scroll'
}

/**
 * Whether the desktop lock engages now. Engages when real input has been idle at least the timeout
 * (PLAT-220 rule 2). `lastRealInputAt` and `now` are epoch milliseconds.
 */
export function shouldLockOnIdle(
  lastRealInputAt: number,
  now: number,
  timeoutMinutes: number,
): boolean {
  if (
    !Number.isFinite(lastRealInputAt) ||
    !Number.isFinite(now) ||
    lastRealInputAt < 0 ||
    now < lastRealInputAt
  ) {
    return false
  }
  return now - lastRealInputAt >= normalizeIdleTimeout(timeoutMinutes) * 60_000
}

/**
 * Whether returning from the background skips the lock (PLAT-746 rule 2). Returning within the
 * configured delay skips it; a delay of `0` locks on backgrounding, so nothing is skipped.
 * System dialogs (share sheets, pickers) must be reported as `inSystemDialog` and never count as
 * leaving the app (PLAT-746 rule 3).
 */
export function skipsLockOnReturn(
  backgroundedAt: number,
  returnedAt: number,
  timingMs: number,
  inSystemDialog = false,
): boolean {
  if (inSystemDialog) return true
  if (
    !Number.isFinite(backgroundedAt) ||
    !Number.isFinite(returnedAt) ||
    backgroundedAt < 0 ||
    returnedAt < backgroundedAt
  ) {
    return false
  }
  const delay = normalizeLockTiming(timingMs)
  if (delay === 0) return false
  return returnedAt - backgroundedAt < delay
}

/**
 * Locked-state snapshot to persist so the lock survives process death (PLAT-746 rule 4). Only the
 * fact of being locked is stored, never anything about the unlock method or content.
 */
export interface PersistedLockState {
  locked: boolean
  lockedAt: number
}

export function restoreLockState(state: PersistedLockState | null | undefined): boolean {
  return state?.locked === true && Number.isFinite(state.lockedAt)
}

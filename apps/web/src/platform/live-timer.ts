'use client'

/**
 * Live timer notification bridge — the webview side of the OS countdown.
 *
 * The countdown itself is native on both platforms, and for the same reason: a webview that is
 * backgrounded, throttled or killed stops running JavaScript, so anything drawn by a per-second
 * loop freezes exactly when the user has put the phone down and wants to see the time.
 *
 * - **Android** posts an ongoing notification whose chronometer is rendered by SystemUI from the
 *   end instant (`setUsesChronometer` + `setChronometerCountDown`). The app does no per-second
 *   work; the shade counts on its own, with the screen off, with the app gone.
 * - **Windows** has no chronometer, so the shell updates the tray tooltip on a slow cadence while
 *   a session runs, and stops the cadence the moment it does not (see `live_timer.rs`).
 *
 * What crosses the bridge is a {@link LiveTimerPayload}: an end instant, not a remaining count.
 * Every call resolves to a no-op off the native shells, and every failure is swallowed into
 * `false` — a notification that cannot be shown must never take the timer down with it.
 */

import { isTauri } from '@/lib/transport'
import {
  parseLiveTimerAction,
  type LiveTimerAction,
  type LiveTimerPayload,
} from '@learning-hub/core/focus-timer'

/** The shell that can show a live countdown, or null where nothing can. */
export type LiveTimerPlatform = 'android' | 'windows'

/** Tauri event the native side fires when a notification action is pressed. */
export const LIVE_TIMER_ACTION_EVENT = 'focus-timer-action'

/**
 * Whether this bundle is inside the native shell.
 *
 * Read defensively: a test double or a web-only bundle can carry a transport module that has no
 * `isTauri`, and asking is not a reason to throw at a timer that is running perfectly well.
 */
function inNativeShell(): boolean {
  try {
    return isTauri === true
  } catch {
    return false
  }
}

/**
 * Which native surface this bundle can drive. iOS is left out on purpose: its Live Activity needs
 * a widget extension target this repo does not build (the same gap as the home-screen widgets).
 */
export function liveTimerPlatform(): LiveTimerPlatform | null {
  if (!inNativeShell() || typeof navigator === 'undefined') return null
  if (/android/i.test(navigator.userAgent)) return 'android'
  return 'windows'
}

async function invokeLiveTimer<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T | null> {
  if (liveTimerPlatform() === null) return null
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    return await invoke<T>(command, args)
  } catch {
    // An older shell that predates the command, or a plugin that refused: the timer keeps running
    // without a notification rather than surfacing a failure the user cannot act on.
    return null
  }
}

/**
 * Show, move or withdraw the countdown. `null` withdraws it — the caller passes the engine's own
 * `liveTimerPayload`, which is null whenever there is nothing to count down, so a finished block
 * can never leave a stale countdown in the shade.
 *
 * Returns whether the shell accepted it. The caller does not act on `false`: the timer is the
 * feature and the notification is the courtesy.
 */
export async function syncLiveTimer(payload: LiveTimerPayload | null): Promise<boolean> {
  if (payload === null) return stopLiveTimer()
  const answer = await invokeLiveTimer<unknown>('focus_timer_notification_show', {
    payloadJson: JSON.stringify(payload),
  })
  return answer !== null
}

/** Withdraw the countdown (idle, cancelled, or the block was handed to another device). */
export async function stopLiveTimer(): Promise<boolean> {
  const answer = await invokeLiveTimer<unknown>('focus_timer_notification_stop')
  return answer !== null
}

/**
 * Read an action the notification took while no webview was listening, and clear it.
 *
 * Android's Pause and Stop buttons run in the app process whether or not the webview is alive. When
 * it is alive the shell fires {@link LIVE_TIMER_ACTION_EVENT} and the provider applies the action
 * straight away; when it is not, the action is parked here so the next mount applies it instead of
 * showing a running timer the user already paused.
 */
export async function takePendingLiveTimerAction(): Promise<LiveTimerAction | null> {
  const answer = await invokeLiveTimer<unknown>('focus_timer_pending_action')
  return parseLiveTimerAction(answer)
}

/**
 * Subscribe to notification actions taken while the app is running. Returns the unsubscribe
 * function, or null when this host has no live notification.
 */
export async function onLiveTimerAction(
  handler: (action: LiveTimerAction) => void,
): Promise<(() => void) | null> {
  if (liveTimerPlatform() === null) return null
  try {
    const { listen } = await import('@tauri-apps/api/event')
    // The shell sends `{ action }`, not a bare string: the payload is the one shape every Tauri
    // bridge speaks, and a wrapper keeps a future second field from changing the message type.
    const unlisten = await listen<{ action?: unknown }>(LIVE_TIMER_ACTION_EVENT, (event) => {
      const action = parseLiveTimerAction(event.payload?.action)
      if (action !== null) handler(action)
    })
    return unlisten
  } catch {
    return null
  }
}

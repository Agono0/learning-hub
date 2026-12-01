'use client'

/**
 * Screen wake lock for a focus session (AMB-002.5).
 *
 * Opt-in, device-local, and honest about what the browser allows: the Screen
 * Wake Lock API is not in every browser, the tab loses the lock when it is
 * hidden, and the platform may refuse the request (low battery, for example).
 * This hook re-acquires on `visibilitychange` and reports the state it actually
 * has instead of assuming the lock is held.
 *
 * The preference lives in localStorage under `ambient.wake-lock` because a wake
 * lock is a property of this device's screen, not of the account.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

/** Storage key for the opt-in, read by the scene screen and the settings row. */
export const WAKE_LOCK_KEY = 'ambient.wake-lock'

export type WakeLockStatus = 'off' | 'unsupported' | 'requesting' | 'active' | 'refused'

interface WakeLockSentinelLike {
  released: boolean
  release: () => Promise<void>
  addEventListener: (type: 'release', listener: () => void) => void
}

interface WakeLockNavigator {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
}

/** True when this browser exposes the Screen Wake Lock API. */
export function wakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') return false
  return typeof (navigator as unknown as WakeLockNavigator).wakeLock?.request === 'function'
}

/** Reads the stored opt-in; anything but an explicit "on" is off. */
export function readWakeLockPreference(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(WAKE_LOCK_KEY) === 'on'
  } catch {
    return false
  }
}

/** Stores the opt-in. A storage failure leaves the session preference alone. */
export function writeWakeLockPreference(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(WAKE_LOCK_KEY, on ? 'on' : 'off')
  } catch {
    // Private mode or a full quota: the toggle still works for this session.
  }
}

/**
 * Holds a screen wake lock while `enabled` and the tab is visible.
 *
 * Returns the live status and a `retry` for the refused case, so the control can
 * offer a second attempt after the user frees battery or plugs in.
 */
export function useWakeLock(enabled: boolean): { status: WakeLockStatus; retry: () => void } {
  const [status, setStatus] = useState<WakeLockStatus>(enabled ? 'requesting' : 'off')
  const [attempt, setAttempt] = useState(0)
  const sentinel = useRef<WakeLockSentinelLike | null>(null)

  const release = useCallback(async () => {
    const held = sentinel.current
    sentinel.current = null
    if (!held) return
    try {
      await held.release()
    } catch {
      // Already gone (the tab was hidden or the platform reclaimed it).
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      void release()
      setStatus('off')
      return
    }
    if (!wakeLockSupported()) {
      setStatus('unsupported')
      return
    }

    let cancelled = false

    const acquire = async () => {
      if (cancelled || document.visibilityState !== 'visible') return
      if (sentinel.current && !sentinel.current.released) {
        setStatus('active')
        return
      }
      setStatus('requesting')
      try {
        const lock = await (navigator as unknown as WakeLockNavigator).wakeLock!.request('screen')
        if (cancelled) {
          void lock.release()
          return
        }
        sentinel.current = lock
        lock.addEventListener('release', () => {
          if (sentinel.current === lock) sentinel.current = null
        })
        setStatus('active')
      } catch {
        if (!cancelled) setStatus('refused')
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire()
      else void release()
    }

    void acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      void release()
    }
  }, [enabled, attempt, release])

  return { status, retry: () => setAttempt((n) => n + 1) }
}

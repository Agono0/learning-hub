'use client'

/**
 * Keeps the screen awake while a text is open (settings > appearance).
 *
 * The Wake Lock API is optional, needs a visible page and can refuse; a refusal is not an error
 * state, so it is dropped rather than surfaced. The lock is released when the surface closes or the
 * page is hidden, and asked for again when it comes back, because the browser releases it on hide
 * whether or not the reader asked for that.
 */
import { useEffect } from 'react'
import { useStoredSetting } from '@/lib/settings-store'

interface WakeLockSentinel {
  release(): Promise<void>
}

interface WakeLockLike {
  request(kind: 'screen'): Promise<WakeLockSentinel>
}

function wakeLock(): WakeLockLike | null {
  if (typeof navigator === 'undefined') return null
  const api = (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock
  return api && typeof api.request === 'function' ? api : null
}

export function useKeepScreenOn(active: boolean): void {
  const enabled = useStoredSetting<boolean>('appearance.keep-screen-on-while-reading')
  useEffect(() => {
    if (!active || !enabled) return
    const api = wakeLock()
    if (!api) return

    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    const acquire = () => {
      api
        .request('screen')
        .then((lock) => {
          if (cancelled) void lock.release().catch(() => {})
          else sentinel = lock
        })
        .catch(() => {})
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') acquire()
    }

    acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (sentinel) void sentinel.release().catch(() => {})
    }
  }, [active, enabled])
}

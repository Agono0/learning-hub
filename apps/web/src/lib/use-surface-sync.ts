'use client'

/**
 * React binding for `SurfaceSync`: one engine per mounted screen, read through
 * `useSyncExternalStore`, refreshed when the tab regains focus or the network returns.
 *
 * The engine is created in an effect-free `useState` initialiser but only started in an effect, so
 * server render and the first client render both see the empty state and match.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import {
  SurfaceSync,
  safeStorage,
  type SurfaceSnapshot,
  type SurfaceSyncConfig,
} from '@/lib/surface-sync'

/** Do not re-ask the server on focus more often than this. */
const FOCUS_REFRESH_MIN_MS = 15_000

export function useSurfaceSync<T extends object>(
  config: Omit<SurfaceSyncConfig<T>, 'storage'>,
): {
  state: T
  status: SurfaceSnapshot<T>['status']
  hydrated: boolean
  update: SurfaceSync<T>['update']
  retry: () => void
} {
  const [engine] = useState(() => new SurfaceSync<T>({ ...config, storage: safeStorage() }))
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot)

  useEffect(() => {
    void engine.start()
    let last = Date.now()
    const ask = () => {
      if (Date.now() - last < FOCUS_REFRESH_MIN_MS) return
      last = Date.now()
      void engine.refresh()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') ask()
    }
    const onOnline = () => {
      last = Date.now()
      void engine.flush().then(() => engine.refresh())
    }
    const onLeave = () => void engine.flush()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    window.addEventListener('pagehide', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('pagehide', onLeave)
      void engine.flush()
      engine.stop()
    }
  }, [engine])

  const retry = useCallback(() => {
    void engine.flush().then(() => engine.refresh())
  }, [engine])

  return {
    state: snap.state,
    status: snap.status,
    hydrated: snap.hydrated,
    update: engine.update.bind(engine),
    retry,
  }
}

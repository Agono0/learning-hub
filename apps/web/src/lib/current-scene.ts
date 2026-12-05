'use client'

/**
 * The scene this device is showing (spec 08 file 46, AMB-046): one value for both screens.
 *
 * `/scene` writes it when a scene is chosen, and `/focus` reads it so the Focus Time page names
 * the scene the running block plays and opens the immersive screen on the same scene. It used to
 * live only inside the scene route, which is why the focus page could not tell you what scene you
 * were in and the scene route could not tell the focus page anything.
 *
 * Device-local on purpose: the choice is about this screen, not about the account, so it stays in
 * device storage (the same key the scene route has always written, so a saved choice survives this
 * change) and it is broadcast on the same-tab event, the way the settings store broadcasts a write.
 */

import { useEffect, useState } from 'react'
import { readDeviceStorage, writeDeviceStorage } from './device-storage'

/** The key the scene route has written since the route shipped. */
export const CURRENT_SCENE_KEY = 'ambient.current-scene'

/** Same-tab broadcast of a scene choice; `storage` events only cross tabs. */
export const CURRENT_SCENE_EVENT = 'lh-current-scene-changed'

/** The chosen scene id, or null when this device never chose one. */
export function readCurrentScene(): string | null {
  const raw = readDeviceStorage(CURRENT_SCENE_KEY)
  return raw === null || raw.trim() === '' ? null : raw
}

/** Remember the choice for both screens. Returns false when this device could not store it. */
export function writeCurrentScene(id: string): boolean {
  const ok = writeDeviceStorage(CURRENT_SCENE_KEY, id)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<string>(CURRENT_SCENE_EVENT, { detail: id }))
  }
  return ok
}

/**
 * The chosen scene id, kept in sync with the other screen. Renders null on the server and the
 * first client paint (storage is not readable there), then the stored value.
 */
export function useCurrentScene(): string | null {
  const [sceneId, setSceneId] = useState<string | null>(null)
  useEffect(() => {
    const sync = () => setSceneId(readCurrentScene())
    sync()
    window.addEventListener(CURRENT_SCENE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(CURRENT_SCENE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return sceneId
}

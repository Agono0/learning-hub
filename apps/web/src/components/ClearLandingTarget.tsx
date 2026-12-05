'use client'

/**
 * Forgets the remembered landing path when the app answers with 404.
 *
 * `appearance.landing-page` set to `last_visited` can point at a page that has
 * since gone (a deleted deck, a removed course). The boot script cannot know
 * that, so the miss happens once: the 404 renders as it always did, this clears
 * the stored path, and the next launch lands on Today instead of missing again.
 */

import { useEffect } from 'react'
import { LAST_PATH_KEY } from '@/lib/landing-init'

export function ClearLandingTarget() {
  useEffect(() => {
    try {
      window.localStorage.removeItem(LAST_PATH_KEY)
    } catch {
      /* storage blocked: nothing to clear */
    }
  }, [])
  return null
}

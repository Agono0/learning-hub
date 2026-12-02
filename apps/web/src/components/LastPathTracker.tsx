'use client'

/**
 * Remembers the last page the learner visited, for `appearance.landing-page`
 * set to `last_visited`. Renders nothing.
 *
 * It records only paths the app may land on (see `isLandingTarget`), so the
 * root and settings are never stored, and the stored path is written after the
 * page rendered, which means it resolved at least once.
 */

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { LAST_PATH_KEY, isLandingTarget } from '@/lib/landing-init'

export function LastPathTracker() {
  const pathname = usePathname()
  useEffect(() => {
    if (!isLandingTarget(pathname)) return
    try {
      window.localStorage.setItem(LAST_PATH_KEY, JSON.stringify(pathname))
    } catch {
      /* storage full or blocked: the landing choice falls back to Today */
    }
  }, [pathname])
  return null
}

'use client'

/**
 * Pause an ambient CSS loop when nobody can see it.
 *
 * The motion law allows one kind of infinite animation: an ambient loop, at least 18s per
 * cycle and ultra-low contrast (`ambient.cycleS` in `./tokens`). A loop that keeps painting in
 * a background tab or below the fold is a battery cost and, for anyone who left the tab open
 * while something else demands attention, a distraction with no upside.
 *
 * The hook writes `data-ambient-paused` on the element and nothing else. `globals.css` owns the
 * rule (`[data-ambient][data-ambient-paused='true'] { animation-play-state: paused }`), so the
 * pause survives a re-render, needs no inline style, and works for CSS-only loops.
 *
 * Reduced motion is handled separately and earlier: the CSS clamp in `globals.css` stops every
 * animation outright, so this hook never has to fight it.
 */

import { useEffect, type RefObject } from 'react'

export function useAmbientPause(ref: RefObject<HTMLElement | null>, enabled = true): void {
  useEffect(() => {
    const element = ref.current
    if (!element || !enabled) return

    let tabHidden = document.visibilityState === 'hidden'
    let onScreen = true

    const apply = () => {
      if (tabHidden || !onScreen) element.setAttribute('data-ambient-paused', 'true')
      else element.removeAttribute('data-ambient-paused')
    }

    const onVisibility = () => {
      tabHidden = document.visibilityState === 'hidden'
      apply()
    }

    document.addEventListener('visibilitychange', onVisibility)

    let observer: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) onScreen = entry.isIntersecting
        apply()
      })
      observer.observe(element)
    }

    apply()

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      observer?.disconnect()
      element.removeAttribute('data-ambient-paused')
    }
  }, [ref, enabled])
}

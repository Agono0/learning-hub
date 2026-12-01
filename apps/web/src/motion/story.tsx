'use client'

/**
 * Story-surface motion: smooth scrolling, scroll-scrubbed choreography and kinetic type.
 *
 * This module is the ONLY place that statically imports `gsap`, its plugins, `@gsap/react`
 * and `lenis`, so it must never be imported statically by app code — load it through
 * `next/dynamic(() => import('@/motion/story'), { ssr: false })`. `check:motion` flags a
 * static import of this path. Keeping it behind a dynamic import is what keeps GSAP out of
 * the initial chunk (it is ~70 kB min+gzip with ScrollTrigger and SplitText).
 *
 * Every export here is story-surface only (`docs/ui-design-signature.md` §5.8) and every one
 * is an OFF-SWITCH under reduced motion, e-ink, or the low tier: the final composed state
 * renders, nothing fades, nothing scrolls differently.
 */

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import React, { useRef, type ReactElement, type ReactNode } from 'react'
import { prefersStillness, readMotionCapability } from './capability'
import { scrub, travel } from './tokens'

gsap.registerPlugin(ScrollTrigger, SplitText)

/** Arabic and other RTL-script codepoints. Splitting those breaks shaping and order. */
const RTL_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/

/**
 * Whether text in this element may be split into lines/words. Latin-only, by policy: Arabic
 * text (and anything in an RTL document) is revealed with a mask instead, because SplitText
 * surgery on connected script destroys the shaping and the visual order.
 */
export function canSplitText(element: HTMLElement | null): boolean {
  if (!element) return false
  if (document.documentElement.dir === 'rtl' || element.closest('[dir="rtl"]')) return false
  return !RTL_SCRIPT.test(element.textContent ?? '')
}

/** True when story motion may run at all: not still, and not a constrained device. */
function storyAllowed(): boolean {
  if (prefersStillness()) return false
  const { tier } = readMotionCapability()
  return tier === 'high'
}

export interface SmoothScrollProps {
  children: ReactNode
  className?: string
}

/**
 * Lenis smooth scrolling for a story surface. Never a global setting: the app has nested
 * scrollers, sticky review sessions and focus timers, so smooth scrolling is scoped to the
 * story wrapper and destroyed on unmount. Native scroll stays the source of truth — keyboard,
 * trackpad, screen readers and anchor jumps all keep working — and the whole wrapper is a
 * no-op under reduced motion, e-ink and the low tier.
 */
export function SmoothScroll({ children, className }: SmoothScrollProps): ReactElement {
  useGSAP(() => {
    if (!storyAllowed()) return
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true })
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(raf)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
    }
  }, [])

  return (
    <div className={className} data-smooth-scroll="on">
      {children}
    </div>
  )
}

export interface ScrollScrubProps {
  children: ReactNode
  className?: string
}

/**
 * Scrubbed storytelling: every `[data-scrub]` descendant rises and fades in as it crosses the
 * viewport, driven by scroll position with `scrub: 1.2`. It never traps the scroll, never
 * pins past a viewport without an escape, and never listens for `wheel`. With reduced motion
 * or on a constrained device it renders the final state and creates no trigger at all.
 */
export function ScrollScrub({ children, className }: ScrollScrubProps): ReactElement {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!storyAllowed() || !scope.current) return
      const targets = gsap.utils.toArray<HTMLElement>('[data-scrub]', scope.current)
      for (const target of targets) {
        gsap.fromTo(
          target,
          { y: travel.revealMax, opacity: 0.001 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: target,
              start: 'top 85%',
              end: 'top 45%',
              scrub: scrub.smooth,
            },
          },
        )
      }
    },
    { scope },
  )

  return (
    <div ref={scope} className={className} data-scrub-root>
      {children}
    </div>
  )
}

export interface KineticLinesProps {
  children: ReactNode
  className?: string
}

/**
 * Kinetic type: the headline's lines rise into place once. On Latin text the lines are split
 * with SplitText; on Arabic (or any RTL context) the element is left intact and revealed with
 * a clip-path mask, so the script is never cut apart. Reduced motion renders it settled.
 */
export function KineticLines({ children, className }: KineticLinesProps): ReactElement {
  const ref = useRef<HTMLHeadingElement>(null)

  useGSAP(
    () => {
      if (!storyAllowed() || !ref.current) return
      if (!canSplitText(ref.current)) {
        gsap.fromTo(
          ref.current,
          { clipPath: 'inset(0 0 100% 0)' },
          { clipPath: 'inset(0 0 0% 0)', duration: 0.6, ease: 'power3.out' },
        )
        return
      }
      const split = SplitText.create(ref.current, { type: 'lines', linesClass: 'motion-line' })
      gsap.fromTo(
        split.lines,
        { yPercent: 110, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.06 },
      )
      return () => split.revert()
    },
    { scope: ref },
  )

  return (
    <h2 ref={ref} className={className}>
      {children}
    </h2>
  )
}

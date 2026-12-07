'use client'

/**
 * `MotionSurface` — the registration entry point every new UI surface uses.
 *
 *   <MotionSurface id="decks.list" as="section" className="grid gap-3">
 *     {decks.map((deck, i) => (
 *       <MotionItem key={deck.id} index={i}>…</MotionItem>
 *     ))}
 *   </MotionSurface>
 *
 * The registered archetype decides the motion; this component supplies the tokens, the
 * stagger cap, the reduced-motion fallback and the device-tier gate, so a new surface never
 * picks a number. `id` is a `MotionSurfaceId`, so an unregistered surface does not compile.
 *
 * SSR (load-bearing, same rule as `src/lib/motion.tsx`): the server renders the FINAL state.
 * Every motion element carries `initial={false}` and the hidden state is applied imperatively
 * from an isomorphic layout effect, only when motion is actually allowed. 38 integration
 * tests render components with `renderToString` and the Playwright smoke fails on hydration
 * mismatch, so never move a hidden value into `initial` or into render-time styles.
 */

import { motion, useAnimationControls, useInView, type Transition } from 'framer-motion'
import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react'
import { useMotionCapability, type MotionCapability } from './capability'
import { MOTION_SURFACES, type MotionSurfaceId, type MotionSurfaceSpec } from './surfaces'
import { duration, ease, scale, staggerDelay, travel } from './tokens'

const useIsoLayoutEffect: typeof useLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

/** The settle curve as a mutable bezier tuple (framer's `ease` type). */
const settleEase: [number, number, number, number] = [...ease.settle]
const enterEase: [number, number, number, number] = [...ease.enter]

interface SurfaceContextValue {
  /** Whether children of this surface should animate at all. */
  animate: boolean
  capability: MotionCapability
}

const SurfaceContext = createContext<SurfaceContextValue>({
  animate: false,
  capability: { tier: 'off', reduced: true, coarse: false, saveData: false },
})

/** Read the enclosing surface's motion permission (used by `MotionItem`). */
export function useSurfaceMotion(): SurfaceContextValue {
  return useContext(SurfaceContext)
}

const TAGS = {
  div: motion.div,
  main: motion.main,
  section: motion.section,
  ul: motion.ul,
  li: motion.li,
  article: motion.article,
} as const

export interface MotionSurfaceProps {
  id: MotionSurfaceId
  children: ReactNode
  className?: string
  /** Rendered tag. Defaults to `div`. */
  as?: keyof typeof TAGS
  /** The element's text direction, for a surface that is the page's own landmark. */
  dir?: 'ltr' | 'rtl' | 'auto'
  /**
   * Seconds to wait before the entrance starts. Capped at the stagger ceiling
   * (`staggerDelay`), so a page cannot schedule a late block by passing a big number.
   */
  delayS?: number
  /** Rise distance in pixels. Clamped to `travel.revealMax`; defaults to `travel.reveal`. */
  y?: number
  /**
   * Start the entrance under a blur of this many pixels and resolve to sharp. This is the blur
   * reveal: the page's opening block arrives out of focus rather than simply fading up.
   */
  blur?: number
  /** Override the entrance duration, in milliseconds. Defaults to `duration.base`. */
  durationMs?: number
  /**
   * `mount` (default) runs the entrance when the surface mounts. `view` waits until the
   * surface is 10% inside the viewport, once, for blocks below the fold.
   */
  when?: 'mount' | 'view'
  /** The element's language, for a surface whose text is not in the page's language. */
  lang?: string
  /** Test hook, forwarded to the rendered element. */
  'data-testid'?: string
}

/**
 * A registered motion surface. Static surfaces render as a plain element with no motion
 * props at all; every other archetype animates once, on mount, on the settle curve.
 */
export function MotionSurface({
  id,
  children,
  className,
  as = 'div',
  dir,
  delayS,
  y,
  blur = 0,
  durationMs,
  when = 'mount',
  lang,
  'data-testid': testId,
}: MotionSurfaceProps): ReactElement {
  const spec: MotionSurfaceSpec = MOTION_SURFACES[id]
  const capability = useMotionCapability()
  const controls = useAnimationControls()
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const Tag = TAGS[as] as typeof motion.div

  const still = spec.archetype === 'static' || spec.archetype === 'press'
  const tierBlocked = spec.tier === 'high-only' && capability.tier !== 'high'
  const animate = capability.tier !== 'off' && !still && !tierBlocked
  // A list-stagger container does not move itself: its MotionItem children land in sequence.
  const selfMoves = animate && spec.archetype !== 'list-stagger'
  const rise = Math.min(Math.max(y ?? travel.reveal, 0), travel.revealMax)
  const delay = Math.min(Math.max(delayS ?? 0, 0), staggerDelay(Number.MAX_SAFE_INTEGER))
  const softness = Math.max(blur, 0)
  const entranceMs = durationMs ?? duration.base

  useIsoLayoutEffect(() => {
    if (!selfMoves) return
    if (spec.archetype === 'masked-reveal') controls.set({ clipPath: 'inset(0 0 100% 0)' })
    else if (softness > 0) controls.set({ opacity: 0, y: rise, filter: `blur(${softness}px)` })
    else controls.set({ opacity: 0, y: rise })
  }, [selfMoves, controls, spec.archetype, rise, softness])

  useIsoLayoutEffect(() => {
    if (!selfMoves || (when === 'view' && !inView)) return
    if (spec.archetype === 'masked-reveal') {
      controls.start({
        clipPath: 'inset(0 0 0% 0)',
        transition: { duration: duration.base / 1000, ease: enterEase, delay },
      })
      return
    }
    controls.start({
      opacity: 1,
      y: 0,
      ...(softness > 0 ? { filter: 'blur(0px)' } : {}),
      transition: { duration: entranceMs / 1000, ease: settleEase, delay },
    })
  }, [selfMoves, controls, spec.archetype, delay, when, inView, softness, entranceMs])

  if (spec.archetype === 'static') {
    const Plain =
      as === 'main'
        ? 'main'
        : as === 'section'
          ? 'section'
          : as === 'ul'
            ? 'ul'
            : as === 'li'
              ? 'li'
              : as === 'article'
                ? 'article'
                : 'div'
    return (
      <Plain
        className={className}
        dir={dir}
        lang={lang}
        data-testid={testId}
        data-motion={id}
        data-motion-archetype={spec.archetype}
      >
        <SurfaceContext.Provider value={{ animate: false, capability }}>
          {children}
        </SurfaceContext.Provider>
      </Plain>
    )
  }

  return (
    <Tag
      ref={ref as never}
      initial={false}
      animate={controls}
      className={className}
      dir={dir}
      lang={lang}
      data-testid={testId}
      data-motion={id}
      data-motion-archetype={spec.archetype}
    >
      <SurfaceContext.Provider value={{ animate, capability }}>{children}</SurfaceContext.Provider>
    </Tag>
  )
}

export interface MotionItemProps {
  children: ReactNode
  /** Zero-based position, used for the stagger delay (capped at 260ms). */
  index?: number
  className?: string
}

/**
 * A child of a `list-stagger` surface. Lands once, on the settle curve, delayed by
 * `staggerDelay(index)`; renders plain when the surface is not animating (reduced motion,
 * low tier, or a static surface).
 */
export function MotionItem({ children, index = 0, className }: MotionItemProps): ReactElement {
  const { animate } = useSurfaceMotion()
  const controls = useAnimationControls()

  useIsoLayoutEffect(() => {
    if (!animate) return
    controls.set({ opacity: 0, y: travel.reveal })
    controls.start({
      opacity: 1,
      y: 0,
      transition: {
        duration: duration.base / 1000,
        ease: settleEase,
        delay: staggerDelay(index),
      },
    })
  }, [animate, controls, index])

  return (
    <motion.div initial={false} animate={controls} className={className}>
      {children}
    </motion.div>
  )
}

/** The press transition used by tactile controls (scale only, never layout). */
export const pressTransition: Transition = {
  duration: duration.press / 1000,
  ease: settleEase,
}

/** The scale a pressed control shrinks to. */
export const pressScale = scale.press

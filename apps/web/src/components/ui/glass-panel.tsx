'use client'

/**
 * GlassPanel: the app's glass surface, now rendered by Aceternity's LiquidGlass.
 *
 * Why this file exists. `LiquidGlass` (components/ui/liquid-glass.tsx, copied unmodified from
 * `npx shadcn@latest add @aceternity/liquid-glass`) is a `<div>` that paints its own surface. Every
 * card in this app is a semantic element (`<section>`, `<article>`, `<li>`) with the card's padding,
 * grid and text utilities on it, so swapping the element for a `<div>` would rewrite each call site's
 * markup. This wrapper keeps the call site's element and utilities and paints the library surface as
 * a layer behind them, which is the one composition the library's own demos use (glass behind
 * content, content on top).
 *
 * It is an adapter, not a re-implementation: every optical decision (radius, rim, displacement,
 * aberration, frost, tint, the Chromium/Safari/Firefox fallback, reduce-transparency) belongs to the
 * library component and is passed straight through by its own prop names.
 *
 * Adoption is one line per call site:
 *
 *   before:  <section className="glass rounded-3xl p-4 sm:p-5">
 *   after:   <GlassPanel as="section" radius={24} className="p-4 sm:p-5">
 *
 * `radius` is the corner radius in px, because LiquidGlass builds its displacement map from it; it is
 * also written onto the element, so the hairline, the surface and the content clip agree. Pass the
 * same number the old `rounded-*` class gave: 24 for `rounded-3xl`, 16 for `rounded-2xl`.
 */
import { useEffect, useRef } from 'react'
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { LiquidGlass } from './liquid-glass'

export interface GlassPanelOwnProps {
  /** The element to render. Defaults to `div`; the glass itself is always a layer behind it. */
  as?: ElementType
  /** Corner radius in px. 24 matches `rounded-3xl`, 16 matches `rounded-2xl`. */
  radius?: number
  /**
   * White body tint 0–1, passed to LiquidGlass. Default 0.14 rather than the library's 0.12: the
   * pane has to sit visibly lighter than the page behind it or the edge has nothing to separate.
   * It does not go higher than this: the tint is white, so in dark mode every point of it lifts the
   * backdrop under light text. At 0.18 the faint body text measured 4.18:1 over the warm wash, and
   * the answer is to lower the tint, not the text.
   */
  tint?: number
  /** Rim band that bends light, in px. */
  bevelDepth?: number
  /** Displacement strength in px. */
  scale?: number
  /** Chromatic aberration spread in px. */
  aberration?: number
  /** Blur after refraction, in px. */
  frost?: number
  /**
   * Set when the panel is itself positioned (`fixed`, `absolute` or `sticky`). The wrapper then
   * drops its own `relative`: `cn` is a plain joiner, not a conflict resolver, so both classes would
   * sit on the element and the stylesheet, not the call site, would decide which one wins. A
   * positioned panel is already a containing block, so the glass layer still has something to inset
   * into, and `isolate` is what keeps that layer behind the content and above the page.
   */
  positioned?: boolean
  className?: string
  children?: ReactNode
}


/**
 * The surface on its own: the library component, positioned as a layer behind whatever it is mounted
 * in, with nothing else. `GlassPanel` mounts it behind a call site's element; a component that is
 * already the card - a motion section that owns a hover lift, say - mounts this directly and gets the
 * same material without a second box or a motion prop travelling through a wrapper's types.
 *
 * The host has to be `isolate relative` (or positioned), which is what keeps the layer behind its
 * content and above the page; the caller owns that, because the caller owns the element.
 */
export function GlassLayer({
  radius = 24,
  tint = 0.12,
  bevelDepth = 37,
  scale = 48,
  aberration = 14,
  frost = 0.4,
}: Pick<GlassPanelOwnProps, 'radius' | 'tint' | 'bevelDepth' | 'scale' | 'aberration' | 'frost'>) {
  return (
    <LiquidGlass
      aria-hidden
      radius={radius}
      tint={tint}
      bevelDepth={bevelDepth}
      scale={scale}
      aberration={aberration}
      frost={frost}
      className="glass-surface"
      style={{ position: 'absolute', inset: 0, zIndex: 0 }}
    />
  )
}

/**
 * The sheen follows the reader instead of a clock.
 *
 * Why it is not a CSS animation: a pane with `backdrop-filter` re-runs its displacement map whenever
 * anything animating overlaps it - measured at 8.5ms/frame on a page that is otherwise at the 16.7ms
 * idle floor, and zero the moment the animation stops, with `will-change`, `contain: paint` and layer
 * promotion all making no difference. A reflection on a timer therefore makes every pane pay all the
 * time. Driving it from the pointer and the scroll means the expensive state only exists while the
 * reader is already interacting, and at rest the pane is a static lit reflection that costs nothing.
 *
 * Reduced motion: no listeners at all; the stylesheet holds the reflection still.
 */
function useDrivenSheen(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const set = (x: number, y: number) => {
      el.style.setProperty('--sheen-x', `${x.toFixed(2)}%`)
      el.style.setProperty('--sheen-y', `${y.toFixed(2)}%`)
    }
    const onPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => set(px * 12 - 6, py * 10 - 5))
    }
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const vh = window.innerHeight || 1
        const t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2)))
        set(-8, t * 7 - 4)
      })
    }

    el.addEventListener('pointermove', onPointer, { passive: true })
    el.addEventListener('pointerdown', onPointer, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', onPointer)
      el.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [ref])
}

export type GlassPanelProps<T extends ElementType = 'div'> = GlassPanelOwnProps &
  Omit<ComponentPropsWithoutRef<T>, keyof GlassPanelOwnProps>

export function GlassPanel<T extends ElementType = 'div'>({
  as,
  radius = 24,
  tint = 0.14,
  bevelDepth,
  scale,
  aberration,
  frost,
  positioned = false,
  className,
  children,
  ...rest
}: GlassPanelProps<T>) {
  const Tag = (as ?? 'div') as ElementType
  const { style, ...elementProps } = rest as { style?: React.CSSProperties }
  const ref = useRef<HTMLElement | null>(null)

  useDrivenSheen(ref)

  return (
    <Tag
      {...elementProps}
      ref={ref as never}
      className={cn('glass-panel isolate', positioned ? undefined : 'relative', className)}
      style={{ borderRadius: radius, ...style }}
    >
      {/*
       * The surface sits at z-index 0, not -1. A negative-z-index child paints below its stacking
       * context's background and Chromium then gives it an empty backdrop, so `backdrop-filter` has
       * nothing to refract: measured on the bench page, the pane at -1 was pixel-identical to the page
       * behind it and the same pane at 0 bends it. Because 0 paints above in-flow content, the
       * stylesheet raises the panel's own children above the surface (`.glass-panel > :not(.glass-surface)`),
       * which keeps the text crisp and on top. `inset: 0` is an inline style rather than a class
       * because LiquidGlass ships `relative` in its own className and our `cn` is a plain joiner, not
       * a conflict resolver.
       */}
      <GlassLayer
        radius={radius}
        tint={tint}
        bevelDepth={bevelDepth}
        scale={scale}
        aberration={aberration}
        frost={frost}
      />
      {/*
       * The sheen is a sibling of the surface, not a pseudo-element inside it. Anything animating
       * inside a `backdrop-filter` element makes that element repaint, and a repaint re-runs the
       * displacement map; measured on one pane, that is 8.5ms/frame on an otherwise idle page, and
       * zero with the animation paused. Out here it is a compositor transform over a cached filter,
       * and the look is identical because a reflection is painted on the surface, not behind it.
       */}
      <span className="glass-sheen" aria-hidden />
      {children}
    </Tag>
  )
}

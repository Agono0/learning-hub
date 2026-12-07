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
  tint = 0.14,
  bevelDepth = 14,
  scale = 48,
  aberration = 6,
  frost = 0.2,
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

  return (
    <Tag
      {...elementProps}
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
      {children}
    </Tag>
  )
}

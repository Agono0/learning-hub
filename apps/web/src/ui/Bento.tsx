'use client'

import React, { useCallback, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { GlassPanel } from '@/components/ui/glass-panel'
import { AuraSvg, type AuraShape } from '@/components/ui/card-aura'
import { cx } from './cx'

/**
 * Bento layout kit. `BentoGrid` is a 12-column container-query grid (see `.bento` in
 * globals.css): tiles reflow by the width of the pane they sit in, so the same markup works in
 * the phone shell, a tablet and a wide desktop. DOM order is reading and tab order; the size
 * classes only change shape.
 */
export function BentoGrid({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('bento', className)} {...rest}>
      {children}
    </div>
  )
}

export type BentoSize = 'stat' | 'sm' | 'md' | 'lg'

export interface BentoTileProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Column span at wider container widths: stat = one of three small tiles, sm = third, md = half, lg = two thirds. */
  size?: BentoSize
  /** Spans two rows in wide containers. */
  tall?: boolean
  /** The one tile the eye should land on (a quiet permanent accent wash). */
  hero?: boolean
  /**
   * A decorative 3D shape behind the pane (glassmorphism). It renders inside the tile at
   * z-index -1, so it shows through the frosted background and never enters the tab order or
   * the accessibility tree.
   */
  aura?: AuraShape
  /** Optional small label above the content. */
  eyebrow?: ReactNode
  /** Render tag. */
  as?: 'section' | 'div' | 'article'
}

/**
 * A bento tile: the app's glass material with a pointer spotlight. The spotlight is hover feedback
 * only (fine pointer, no reduced motion), so it carries no information and never moves layout.
 *
 * The material is LiquidGlass through `GlassPanel`, not the `.panel` class: the dashboard's tiles
 * are the first thing the owner sees, and `.panel` blurs the field behind it without bending it.
 * Radius 18 is what `.panel` gave, and `p-4` is the padding it carried, so a tile keeps its shape.
 */
export function BentoTile({
  size = 'sm',
  tall,
  hero,
  aura,
  eyebrow,
  as = 'section',
  className,
  children,
  style,
  onPointerMove,
  ...rest
}: BentoTileProps) {
  const Tag = as as 'section'
  const handleMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      onPointerMove?.(e)
      if (e.pointerType !== 'mouse') return
      const r = e.currentTarget.getBoundingClientRect()
      e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
      e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
    },
    [onPointerMove],
  )
  return (
    <GlassPanel
      as={Tag}
      radius={18}
      className={cx(
        'bento-tile p-4',
        `bento-${size}`,
        tall && 'bento-tall',
        hero && 'bento-hero',
        className,
      )}
      style={style as CSSProperties}
      onPointerMove={handleMove}
      {...rest}
    >
      {aura && (
        <span className="card-aura card-aura--corner" aria-hidden="true">
          <AuraSvg shape={aura} />
        </span>
      )}
      {eyebrow && (
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-tertiary">{eyebrow}</p>
      )}
      {children}
    </GlassPanel>
  )
}

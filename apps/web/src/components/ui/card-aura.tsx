'use client'

import { useId, type ReactNode } from 'react'
import { cn } from './lib'

/**
 * Decorative 3D shapes behind a glass card.
 *
 * Ag's request (Nov 2026): cards are transparent glassmorphism panes, and a coloured 3D shape
 * (star, U/arch, blob, ring, squircle) sits behind each one. The shape is not a picture and
 * carries no information: it is `aria-hidden`, `pointer-events: none`, never animated, and its
 * colours are palette tokens (`--aura-1..3`, derived from the active palette's accent and
 * status hues in globals.css), so switching palette re-tints the shapes with the rest of the UI.
 *
 * Depth comes from three cheap tricks, all visible in the SVG: a two-stop gradient for the
 * body, a low-alpha white highlight offset toward the light (top-left), and a drop shadow from
 * CSS. No WebGL, no per-frame work, nothing to gate behind reduced motion.
 *
 * Usage:
 *   <CardAura shape="star" placement="hero">
 *     <section className="panel">…</section>
 *   </CardAura>
 *
 * The wrapper is a stacking context: shape at z-index 0, the card above it, so the pane's
 * frosted blur tints the shape the way real glass would.
 */
export type AuraShape = 'star' | 'arch' | 'blob' | 'ring' | 'squircle'

/** Where the shape sits relative to the card. Small tiles cannot take a hero-sized shape. */
export type AuraPlacement = 'hero' | 'tile' | 'corner'

export interface CardAuraProps {
  shape?: AuraShape
  placement?: AuraPlacement
  /** Extra classes on the wrapper (layout classes only; never colours). */
  className?: string
  children: ReactNode
}

/** A 5-point star, drawn once in a 200x200 box so every shape shares one coordinate space. */
const STAR_PATH = 'M100 12 122 74 188 76 135 116 154 180 100 142 46 180 65 116 12 76 78 74 Z'
/** A U (arch) shape: two legs and a rounded trough, the "u shape" Ag asked for. */
const ARCH_PATH = 'M34 22h44v72a22 22 0 0 0 44 0V22h44v72a66 66 0 0 1-132 0Z'
/** An organic blob: asymmetric on purpose, so it reads as a 3D body rather than a circle. */
const BLOB_PATH =
  'M104 14c42 0 76 22 82 56 6 34-20 62-52 78-32 16-72 18-96-2-24-20-26-58-10-88 16-30 44-44 76-44Z'
/** A squircle: a rounded square with the superellipse feel of the clay surfaces. */
const SQUIRCLE_PATH =
  'M100 10c46 0 66 6 78 18 12 12 18 32 18 72s-6 60-18 72c-12 12-32 18-78 18s-66-6-78-18c-12-12-18-32-18-72s6-60 18-72C34 16 54 10 100 10Z'

/** Silhouette per shape. The ring is stroked rather than filled, so it needs its own element. */
function shapePath(shape: AuraShape): string {
  if (shape === 'star') return STAR_PATH
  if (shape === 'arch') return ARCH_PATH
  if (shape === 'squircle') return SQUIRCLE_PATH
  return BLOB_PATH
}

/**
 * Clay body: three stop classes in CSS so the gradient is built from palette tokens
 * (`--aura-1-lit`, `--aura-1`, `--aura-1-shade`) instead of hardcoded colours.
 */
function ClayDefs({ gradientId, blurId }: { gradientId: string; blurId: string }) {
  return (
    <defs>
      {/* A wide, off-centre radial gradient is what makes a matte shape look inflated: the
          light sits up and to the left, the body darkens toward the lower right. */}
      <radialGradient id={gradientId} cx="34%" cy="26%" r="86%">
        <stop offset="0%" className="aura-clay-lit" />
        <stop offset="55%" className="aura-clay-base" />
        <stop offset="100%" className="aura-clay-shade" />
      </radialGradient>
      {/* One blur shared by the highlight and the shade; clay has no sharp edges inside. */}
      <filter id={blurId} x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
    </defs>
  )
}

/**
 * The shape alone, for a card that already owns a stacking context (a `.bento-tile` or `.panel`
 * is `position: relative`). Put it in `<span className="card-aura card-aura--inner">` and the CSS
 * paints it behind the pane's content with no extra wrapper element, which matters inside a grid
 * where a wrapper would become the grid item and change the span.
 */
export function AuraSvg({ shape = 'star' }: { shape?: AuraShape }) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const gradientId = `aura-clay-${rawId}`
  const blurId = `aura-soft-${rawId}`
  const d = shapePath(shape)
  return (
    <svg viewBox="0 0 200 200" role="presentation" focusable="false">
      <ClayDefs gradientId={gradientId} blurId={blurId} />
      {shape === 'ring' ? (
        <>
          <circle
            cx="100"
            cy="100"
            r="76"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="34"
          />
          <circle
            cx="94"
            cy="90"
            r="76"
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="10"
            filter={`url(#${blurId})`}
          />
        </>
      ) : (
        <>
          <path d={d} fill={`url(#${gradientId})`} />
          {/* Highlight: a smaller copy pushed toward the light. Blurred and low-opacity, because
              clay is matte — a bright specular dot would read as plastic. */}
          <path
            d={d}
            fill="rgba(255,255,255,0.32)"
            filter={`url(#${blurId})`}
            transform="translate(-7 -9) scale(0.78)"
            style={{ transformOrigin: '100px 100px' }}
          />
          {/* Shade: the same silhouette at the bottom, darkened, which gives the body its weight. */}
          <path
            d={d}
            fill="rgba(0,0,0,0.14)"
            filter={`url(#${blurId})`}
            transform="translate(6 10) scale(0.9)"
            style={{ transformOrigin: '100px 100px' }}
          />
        </>
      )}
    </svg>
  )
}

export function CardAura({
  shape = 'star',
  placement = 'tile',
  className,
  children,
}: CardAuraProps) {
  return (
    <div className={cn('card-aura-host', className)}>
      <span className={cn('card-aura', `card-aura--${placement}`)} aria-hidden="true">
        <AuraSvg shape={shape} />
      </span>
      {children}
    </div>
  )
}

/**
 * The page-level wash the glass samples. One fixed layer behind the app, three blurred blobs in
 * the palette's accent and status hues. Rendered once (see app/layout.tsx), purely decorative,
 * and hidden in e-ink, forced-colors and reduce-transparency modes by globals.css.
 */
export function AmbientAura() {
  return (
    <div className="ambient-aura" aria-hidden="true" data-testid="ambient-aura">
      <span />
      <span />
      <span />
    </div>
  )
}

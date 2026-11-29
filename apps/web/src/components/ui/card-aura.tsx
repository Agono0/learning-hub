'use client'

import { useId, type ReactNode } from 'react'
import { cn } from './lib'

/**
 * Clay 3D shapes seen *through* a glass card.
 *
 * Ag's brief (Nov 2026): the shapes sit behind the card, blurred by the glass, in the soft
 * inflated clay style — chunky primitives with a matte body, a wide gradient and a gentle
 * contact shadow. They are decoration: `aria-hidden`, `pointer-events: none`, never animated,
 * and every colour comes from palette tokens (`--aura-1-lit`, `--aura-1`, `--aura-1-shade`), so
 * a palette switch re-tints them with the rest of the UI.
 *
 * The shape is painted at `z-index: -1` inside the card's own stacking context and blurred, so
 * what a reader sees is a soft coloured form behind the frosted pane: exactly the look of a
 * backdrop-blurred object without needing the shape to be a separate page layer (a card inside
 * a grid cannot gain a wrapper without changing the grid item).
 *
 * Shapes: sphere, torus, capsule (pill), cube with rounded edges, cone, star, heart, cloud.
 */
export type AuraShape =
  'sphere' | 'torus' | 'capsule' | 'cube' | 'cone' | 'star' | 'heart' | 'cloud'

/** Where the shape sits behind the card. Cards are top-aligned, so `corner` keeps clear of text. */
export type AuraPlacement = 'corner' | 'edge' | 'wide'

export interface CardAuraProps {
  shape?: AuraShape
  placement?: AuraPlacement
  /** Extra classes on the wrapper (layout only). */
  className?: string
  children: ReactNode
}

const STAR = 'M100 16 121 72 181 74 133 112 150 172 100 138 50 172 67 112 19 74 79 72 Z'
const HEART =
  'M100 176C60 146 24 118 24 84c0-26 20-44 44-44 16 0 26 8 32 20 6-12 16-20 32-20 24 0 44 18 44 44 0 34-36 62-76 92Z'
const CLOUD =
  'M62 150c-20 0-36-15-36-34 0-18 14-32 32-34 4-22 23-38 45-38 24 0 44 17 47 40 16 3 28 16 28 32 0 19-16 34-36 34Z'
const CONE =
  'M100 18c8 0 14 6 18 16l50 122c4 10-2 20-14 20H46c-12 0-18-10-14-20L82 34c4-10 10-16 18-16Z'

/** A filled silhouette per shape; stroked shapes (torus) are handled separately. */
function shapePath(shape: AuraShape): string | null {
  if (shape === 'star') return STAR
  if (shape === 'heart') return HEART
  if (shape === 'cloud') return CLOUD
  if (shape === 'cone') return CONE
  return null
}

function ClayDefs({ gradientId }: { gradientId: string }) {
  return (
    <defs>
      {/* One wide off-centre radial gradient is the whole clay recipe: lit up-left, deep
          down-right, no specular dot, so the body reads matte. */}
      <radialGradient id={gradientId} cx="34%" cy="26%" r="88%">
        <stop offset="0%" className="aura-clay-lit" />
        <stop offset="55%" className="aura-clay-base" />
        <stop offset="100%" className="aura-clay-shade" />
      </radialGradient>
    </defs>
  )
}

/** The clay body of one shape, drawn in a 200x200 box so every form shares a coordinate space. */
function ClayBody({ shape, fill }: { shape: AuraShape; fill: string }) {
  switch (shape) {
    case 'sphere':
      return <circle cx="100" cy="100" r="82" fill={fill} />
    case 'torus':
      // Two rings, even-odd so the hole is real geometry rather than a white circle on top.
      return (
        <path
          d="M100 20a80 80 0 1 0 0 160 80 80 0 0 0 0-160Zm0 46a34 34 0 1 1 0 68 34 34 0 0 1 0-68Z"
          fill={fill}
          fillRule="evenodd"
        />
      )
    case 'capsule':
      return <rect x="24" y="58" width="152" height="84" rx="42" fill={fill} />
    case 'cube':
      return <rect x="30" y="30" width="140" height="140" rx="34" fill={fill} />
    default:
      return <path d={shapePath(shape) ?? STAR} fill={fill} />
  }
}

/**
 * The shape alone, for a card that already owns a stacking context (a `.bento-tile` or `.panel`
 * is `position: relative`). Put it in `<span className="card-aura card-aura--behind">` and the CSS
 * paints it behind the pane's content, blurred, with no extra wrapper element.
 */
export function AuraSvg({ shape = 'sphere' }: { shape?: AuraShape }) {
  const gradientId = `aura-clay-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const fill = `url(#${gradientId})`
  return (
    <svg viewBox="0 0 200 200" role="presentation" focusable="false">
      <ClayDefs gradientId={gradientId} />
      <ClayBody shape={shape} fill={fill} />
    </svg>
  )
}

export function CardAura({
  shape = 'sphere',
  placement = 'corner',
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
 * The page-level wash the glass samples: three blurred blobs in the palette's accent and status
 * hues, rendered once (app/layout.tsx). Decorative, hidden in e-ink, forced-colors and
 * reduce-transparency modes by globals.css.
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

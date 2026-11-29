'use client'

import { useId, useMemo, type CSSProperties, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { cn } from './lib'

/**
 * Clay 3D shapes seen *through* a glass card.
 *
 * Design brief (from the product owner's requests, Nov 2026): the shapes sit behind the card, blurred by the glass, in the soft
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
  | 'sphere'
  | 'torus'
  | 'capsule'
  | 'cube'
  | 'cone'
  | 'star'
  | 'heart'
  | 'cloud'
  // Twisted liquid forms: a gradient ribbon, a spiral and a soft blob.
  | 'ribbon'
  | 'swirl'
  | 'liquid'

/** Which palette hue a shape wears (1 accent, 2 info, 3 warning). */
export type AuraHue = 1 | 2 | 3


/** Where the shape sits behind the card. Cards are top-aligned, so `corner` keeps clear of text. */
export type AuraPlacement = 'corner' | 'edge' | 'wide' | 'tr' | 'br' | 'bl' | 'tl'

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

function ClayDefs({ gradientId, hue }: { gradientId: string; hue: AuraHue }) {
  return (
    <defs>
      {/* Glossy primitive: lit up-left, deep down-right, plus a soft specular patch drawn
          separately (see Gloss). Tones come from the palette hue, never a literal. */}
      <radialGradient id={gradientId} cx="34%" cy="26%" r="88%">
        <stop offset="0%" className={`aura-lit-${hue}`} />
        <stop offset="55%" className={`aura-base-${hue}`} />
        <stop offset="100%" className={`aura-shade-${hue}`} />
      </radialGradient>
      {/* Twisted liquid forms sweep through all three palette hues, like the abstract
          gradient ribbons in the reference. */}
      <linearGradient id={`${gradientId}-t`} x1="8%" y1="12%" x2="92%" y2="88%">
        <stop offset="0%" className={`aura-lit-${hue}`} />
        <stop offset="48%" className={`aura-base-${(hue % 3) + 1}`} />
        <stop offset="100%" className={`aura-shade-${((hue + 1) % 3) + 1}`} />
      </linearGradient>
      <radialGradient id={`${gradientId}-g`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" className="aura-gloss-hi" />
        <stop offset="100%" className="aura-gloss-lo" />
      </radialGradient>
    </defs>
  )
}

/** Specular highlight: the small bright patch that makes a primitive read as glossy 3D. */
function Gloss({ id, shape }: { id: string; shape: AuraShape }) {
  const fill = `url(#${id}-g)`
  switch (shape) {
    case 'sphere':
      return <ellipse cx="72" cy="62" rx="26" ry="16" transform="rotate(-32 72 62)" fill={fill} />
    case 'capsule':
      return <rect x="44" y="70" width="70" height="12" rx="6" fill={fill} />
    case 'cube':
      return <ellipse cx="68" cy="58" rx="30" ry="12" transform="rotate(-20 68 58)" fill={fill} />
    case 'torus':
      return <ellipse cx="50" cy="56" rx="18" ry="9" transform="rotate(-38 50 56)" fill={fill} />
    case 'ribbon':
    case 'swirl':
    case 'liquid':
      return <ellipse cx="76" cy="66" rx="22" ry="8" transform="rotate(-30 76 66)" fill={fill} />
    default:
      return <ellipse cx="76" cy="66" rx="20" ry="9" transform="rotate(-30 76 66)" fill={fill} />
  }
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
    case 'liquid':
      return (
        <path
          d="M42 118C20 84 44 34 92 30c36-3 40 22 70 30 30 8 30 54 4 82-24 26-62 38-92 26-14-6-26-26-32-50Z"
          fill={`url(#${fill.slice(5, -1)}-t)`}
        />
      )
    default:
      return <path d={shapePath(shape) ?? STAR} fill={fill} />
  }
}

/**
 * The shape alone, for a card that already owns a stacking context (a `.bento-tile` or `.panel`
 * is `position: relative`). Put it in `<span className="card-aura card-aura--behind">` and the CSS
 * paints it behind the pane's content, blurred, with no extra wrapper element.
 */
export function AuraSvg({ shape = 'sphere', hue = 1 }: { shape?: AuraShape; hue?: AuraHue }) {
  const id = `aura-clay-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const fill = `url(#${id})`
  const stroke = `url(#${id}-t)`
  return (
    <svg viewBox="0 0 200 200" role="presentation" focusable="false">
      <ClayDefs gradientId={id} hue={hue} />
      {shape === 'ribbon' ? (
        // A thick S-curve with round caps: the "twisted liquid" ribbon.
        <path
          d="M34 156C28 78 112 150 112 84S168 40 168 50"
          fill="none"
          stroke={stroke}
          strokeWidth="34"
          strokeLinecap="round"
        />
      ) : shape === 'swirl' ? (
        // A spiral of arcs, thick enough to read as a coiled tube.
        <path
          d="M100 100a14 14 0 0 1 28 0a32 32 0 0 1-64 0a50 50 0 0 1 100 0a66 66 0 0 1-132 0"
          fill="none"
          stroke={stroke}
          strokeWidth="18"
          strokeLinecap="round"
        />
      ) : (
        <ClayBody shape={shape} fill={fill} />
      )}
      <Gloss id={id} shape={shape} />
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
    <>
      <div className="ambient-aura" aria-hidden="true" data-testid="ambient-aura">
        <span />
        <span />
        <span />
      </div>
      <ShapeField />
    </>
  )
}

const FIELD_SHAPES: readonly AuraShape[] = [
  'sphere',
  'torus',
  'capsule',
  'cube',
  'star',
  'cone',
  'heart',
  'ribbon',
  'swirl',
  'liquid',
  'cloud',
]

/** FNV-1a string hash: turns the route into a stable seed. */
function hashString(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** mulberry32: a tiny seeded PRNG, so the same route always yields the same scatter. */
function seededRandom(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface FieldShape {
  shape: AuraShape
  hue: AuraHue
  /** Left / top as a percentage of the viewport. */
  x: number
  y: number
  /** Edge length in vmin. */
  size: number
  rotate: number
}

/**
 * Deterministic scatter for one route. Positions come from a seeded PRNG, so SSR and the client
 * agree (no hydration jump) and a page keeps its layout between visits. Sizes and rotations
 * vary; some shapes land under cards (blurred through the glass) and some sit free in the
 * background. Shapes are drawn from a shuffled deck so a page never repeats a form.
 */
export function scatterShapes(seedText: string, count = 9): FieldShape[] {
  const rand = seededRandom(hashString(seedText))
  const deck = [...FIELD_SHAPES]
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return Array.from({ length: count }, (_, i) => ({
    shape: deck[i % deck.length]!,
    hue: ((Math.floor(rand() * 3) % 3) + 1) as AuraHue,
    x: 2 + rand() * 94,
    y: 2 + rand() * 90,
    size: 11 + rand() * 17,
    rotate: Math.round(rand() * 120 - 60),
  }))
}

/** The page-level scatter of glossy and twisted shapes, one fixed layer behind every card. */
export function ShapeField() {
  const pathname = usePathname() ?? '/'
  const shapes = useMemo(() => scatterShapes(pathname), [pathname])
  return (
    <div className="shape-field" aria-hidden="true" data-testid="shape-field">
      {shapes.map((item, i) => (
        <span
          key={`${item.shape}-${i}`}
          className="shape-field__item"
          style={
            {
              left: `${item.x}%`,
              top: `${item.y}%`,
              width: `${item.size}vmin`,
              height: `${item.size}vmin`,
              transform: `translate(-50%, -50%) rotate(${item.rotate}deg)`,
            } as CSSProperties
          }
        >
          <AuraSvg shape={item.shape} hue={item.hue} />
        </span>
      ))}
    </div>
  )
}

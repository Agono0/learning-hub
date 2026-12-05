'use client'

import { useId, useMemo, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { ambientShapesHidden, subscribeAmbientShapes } from '@/motion/use-ambient-shapes'
import { cn } from './lib'

/**
 * Abstract 3D shapes seen *through* a glass card.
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
 * Shapes: twisted liquid forms (ribbon, swirl, wave, twist, loop, liquid, blob) and organic abstracts (drop, crescent, capsule, cone, heart, cloud). No spheres, rings, cubes or stars.
 */
export type AuraShape =
  // Organic abstract forms.
  | 'capsule'
  | 'cone'
  | 'heart'
  | 'cloud'
  | 'drop'
  | 'crescent'
  // Twisted liquid forms: ribbons, spirals and soft blobs with palette gradients.
  | 'ribbon'
  | 'swirl'
  | 'wave'
  | 'twist'
  | 'loop'
  | 'liquid'
  | 'blob'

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

const HEART =
  'M100 176C60 146 24 118 24 84c0-26 20-44 44-44 16 0 26 8 32 20 6-12 16-20 32-20 24 0 44 18 44 44 0 34-36 62-76 92Z'
const CLOUD =
  'M62 150c-20 0-36-15-36-34 0-18 14-32 32-34 4-22 23-38 45-38 24 0 44 17 47 40 16 3 28 16 28 32 0 19-16 34-36 34Z'
const CONE =
  'M100 18c8 0 14 6 18 16l50 122c4 10-2 20-14 20H46c-12 0-18-10-14-20L82 34c4-10 10-16 18-16Z'

/** Filled silhouettes in the 200x200 box. The twisted forms use the sweeping gradient. */
const FILLED: Partial<Record<AuraShape, string>> = {
  heart: HEART,
  cloud: CLOUD,
  cone: CONE,
  // Leaning, wrung-out drop with a curled tail instead of a symmetric teardrop.
  drop: 'M138 18c26 46 50 70 40 108-8 32-44 52-80 44-32-8-54-34-42-62 12-26 40-14 54-40 10-18 8-34 28-50Z',
  crescent: 'M132 20C70 26 30 86 52 140c18 40 70 44 106 12-38 10-78-6-86-46-8-38 14-66 60-86Z',
  // Pinched, S-twisted silhouettes: long axis, a waist and an off-centre bulge, so none reads as an egg or a circle.
  liquid:
    'M30 70C22 40 70 18 104 40c26 17 14 38 40 46 34 10 48 40 22 64-18 16-34 6-52 14-26 12-44 34-66 20C26 168 56 120 44 102 36 90 34 82 30 70Z',
  blob: 'M34 96C28 66 62 56 84 42 108 26 134 22 154 40c20 18-4 36-16 50-12 14 10 30 26 38 16 8 8 32-14 36-28 4-44-12-66-8-22 4-46 0-48-26-2-14 6-22 8-36Z',
}
/** Thick round-capped strokes: the ribbon-like twisted forms. [path, stroke width] */
const STROKED: Partial<Record<AuraShape, [string, number]>> = {
  ribbon: ['M34 156C28 78 112 150 112 84S168 40 168 50', 34],
  // Lopsided spiral: each turn is a different shape and width, so it never reads as concentric rings.
  swirl: ['M24 150C56 176 128 160 126 112S58 92 84 56 156 26 178 70', 18],
  wave: ['M20 120C50 40 84 40 100 104S150 168 180 84', 30],
  twist: ['M52 40C158 28 156 100 100 100S42 168 150 160', 30],
  loop: ['M40 142C36 64 164 136 160 60C158 22 98 34 100 100C102 166 44 172 40 142', 22],
}
const TWISTED_FILL = new Set<AuraShape>(['liquid', 'blob', 'drop', 'crescent'])

function ClayDefs({ gradientId, hue }: { gradientId: string; hue: AuraHue }) {
  return (
    <defs>
      {/* Glossy primitive: lit up-left, deep down-right, plus a soft specular patch drawn
          separately (see Gloss). Tones come from the palette hue, never a literal. */}
      <radialGradient id={gradientId} cx="34%" cy="26%" r="88%">
        <stop offset="0%" stopColor={AURA_FALLBACK_STOP} className={`aura-lit-${hue}`} />
        <stop offset="55%" stopColor={AURA_FALLBACK_STOP} className={`aura-base-${hue}`} />
        <stop offset="100%" stopColor={AURA_FALLBACK_STOP} className={`aura-shade-${hue}`} />
      </radialGradient>
      {/* Twisted liquid forms sweep through all three palette hues, like the abstract
          gradient ribbons in the reference. */}
      <linearGradient id={`${gradientId}-t`} x1="8%" y1="12%" x2="92%" y2="88%">
        <stop offset="0%" stopColor={AURA_FALLBACK_STOP} className={`aura-lit-${hue}`} />
        <stop
          offset="48%"
          stopColor={AURA_FALLBACK_STOP}
          className={`aura-base-${(hue % 3) + 1}`}
        />
        <stop
          offset="100%"
          stopColor={AURA_FALLBACK_STOP}
          className={`aura-shade-${((hue + 1) % 3) + 1}`}
        />
      </linearGradient>
      <radialGradient id={`${gradientId}-g`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={AURA_FALLBACK_STOP} className="aura-gloss-hi" />
        <stop offset="100%" stopColor={AURA_FALLBACK_STOP} className="aura-gloss-lo" />
      </radialGradient>
    </defs>
  )
}

/** Specular highlight: the small bright patch that makes a primitive read as glossy 3D. */
function Gloss({ id, shape }: { id: string; shape: AuraShape }) {
  // Twisted liquid forms are flat sweeping gradients. A glossy highlight turns them into balls, so skip it.
  if (TWISTED_FILL.has(shape) || STROKED[shape]) return null
  const fill = `url(#${id}-g)`
  if (shape === 'capsule') return <rect x="44" y="70" width="70" height="12" rx="6" fill={fill} />
  return <ellipse cx="76" cy="66" rx="22" ry="9" transform="rotate(-30 76 66)" fill={fill} />
}

/** The body of one filled shape, drawn in a 200x200 box so every form shares a coordinate space. */
function ClayBody({ shape, fill, twisted }: { shape: AuraShape; fill: string; twisted: string }) {
  if (shape === 'capsule') return <rect x="24" y="58" width="152" height="84" rx="42" fill={fill} />
  return <path d={FILLED[shape] ?? HEART} fill={TWISTED_FILL.has(shape) ? twisted : fill} />
}

/**
 * The shape alone, for a card that already owns a stacking context (a `.bento-tile` or `.panel`
 * is `position: relative`). Put it in `<span className="card-aura card-aura--behind">` and the CSS
 * paints it behind the pane's content, blurred, with no extra wrapper element.
 */
/**
 * Size and colour defaults that hold if the stylesheet is late or missing: presentation attributes
 * and an inline cap lose to the `.card-aura svg` / `aura-*` rules, but without them an unstyled svg
 * paints at the width of its container (a black mark across the viewport, seen on /apprenticeship).
 */
export const AURA_FALLBACK_STOP = '#d4d4dc'

export function AuraSvg({ shape = 'liquid', hue = 1 }: { shape?: AuraShape; hue?: AuraHue }) {
  const id = `aura-clay-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const stroked = STROKED[shape]
  return (
    <svg
      viewBox="0 0 200 200"
      width={200}
      height={200}
      style={{ maxWidth: '100%', maxHeight: '100%' }}
      role="presentation"
      focusable="false"
      aria-hidden="true"
    >
      <ClayDefs gradientId={id} hue={hue} />
      {stroked ? (
        // Round-capped thick stroke with the sweeping gradient: the twisted ribbon forms.
        <path
          d={stroked[0]}
          fill="none"
          stroke={`url(#${id}-t)`}
          strokeWidth={stroked[1]}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <ClayBody shape={shape} fill={`url(#${id})`} twisted={`url(#${id}-t)`} />
      )}
      <Gloss id={id} shape={shape} />
    </svg>
  )
}

export function CardAura({
  shape = 'liquid',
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
  'ribbon',
  'swirl',
  'wave',
  'twist',
  'loop',
  'liquid',
  'blob',
  'drop',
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
export function scatterShapes(
  seedText: string,
  count = 5,
  band: { from: number; to: number } = { from: 0, to: 1 },
): FieldShape[] {
  const rand = seededRandom(hashString(seedText))
  const deck = [...FIELD_SHAPES]
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  // Stratified layout: one shape per vertical band across the page, with the rows shuffled, so
  // the shapes spread out instead of clustering. Each draw is then checked against the shapes
  // already placed and redrawn (a bounded number of times) until it clears them.
  const rows = Array.from({ length: count }, (_, i) => i)
  for (let i = rows.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[rows[i], rows[j]] = [rows[j]!, rows[i]!]
  }
  const placed: FieldShape[] = []
  for (let i = 0; i < count; i += 1) {
    const shape = deck[i % deck.length]!
    // Soft blobs read heavy, so they stay small (about a third of a card); ribbons can be longer.
    const heavy = shape === 'liquid' || shape === 'blob' || shape === 'drop'
    let candidate: FieldShape | null = null
    for (let attempt = 0; attempt < 40 && !candidate; attempt += 1) {
      const size = heavy ? 6 + rand() * 3 : 8 + rand() * 4
      const next: FieldShape = {
        shape,
        hue: ((Math.floor(rand() * 3) % 3) + 1) as AuraHue,
        x: ((i + 0.15 + rand() * 0.7) / count) * 100,
        // The vertical band belongs to the caller: a page whose cards fill the top of the screen puts
        // the scatter below them, so no shape crosses a card edge. The default is the whole page.
        y: (band.from + (band.to - band.from) * ((rows[i]! + 0.15 + rand() * 0.7) / count)) * 100,
        size,
        rotate: Math.round(rand() * 120 - 60),
      }
      if (placed.every((other) => clearOf(next, other))) candidate = next
      else if (attempt === 39) candidate = next
    }
    placed.push(candidate!)
  }
  return placed
}

/**
 * True when two shapes keep a gap of at least half their combined size. x and y are viewport
 * percentages, sizes are vmin, so the distance is checked under both a landscape and a portrait
 * screen (1% of width is ~1.6vmin in landscape, 1% of height in portrait) and must hold in both.
 */
function clearOf(a: FieldShape, b: FieldShape): boolean {
  const need = (a.size + b.size) * 1.1
  const dx = Math.abs(a.x - b.x)
  const dy = Math.abs(a.y - b.y)
  const landscape = Math.hypot(dx * 1.6, dy)
  const portrait = Math.hypot(dx, dy * 1.6)
  return Math.min(landscape, portrait) >= need
}

/** The page-level scatter of glossy and twisted shapes, one fixed layer behind every card. */
/**
 * Where the scatter may sit on a page whose cards fill the top of the screen.
 *
 * The sites list is a column of rows under the header, so a shape drawn anywhere in the upper half
 * either hides behind a row and shows a sliver under its edge, or crosses the row outright. Both
 * read as a bug. Below half the viewport the shapes sit whole, and the small-screen rule in
 * globals.css already drops all but the first three, so the band has room for what is left.
 */
const LIST_PAGE_BAND = { from: 0.5, to: 0.92 }

export function ShapeField() {
  const pathname = usePathname() ?? '/'
  const shapes = useMemo(
    () => scatterShapes(pathname, 5, pathname === '/sites' ? LIST_PAGE_BAND : undefined),
    [pathname],
  )
  // A page with nothing for the shapes to sit behind withdraws the field, and it is then absent
  // from the document rather than hidden in it (see `use-ambient-shapes`).
  const hidden = useSyncExternalStore(subscribeAmbientShapes, ambientShapesHidden, () => false)
  if (hidden) return null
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

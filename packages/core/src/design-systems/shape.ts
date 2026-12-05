/**
 * Shape, density and elevation tokens (spec MKT-103).
 *
 * Three author choices, each mapped to a small, bounded set of tokens:
 *
 * - **radius** picks a base from four scales and the generator derives card and
 *   control radii from one multiplier, so every radius in the app stays
 *   proportional. Values are clamped to 0-24px in the schema *and* again here,
 *   because a 100px card radius would break layout (rule 2).
 * - **density** changes spacing only, never font size (rule 3): a compact theme
 *   must not make text smaller, or it would fail the contrast table it was
 *   designed against.
 * - **elevation** picks one of three fixed shadow recipes. Shadows are printed
 *   from these constants, never from a document string (rule 5), and at most
 *   three shadow tokens exist (rule 4).
 */
import type { Density, DesignShapeChoices, Elevation, RadiusScale } from './schema'
import type { TokenMap } from './schema'

/** Base radius in px for each scale; `clay` is the app default (20px cards). */
export const RADIUS_BASE: Record<RadiusScale, number> = {
  sharp: 0,
  soft: 6,
  round: 12,
  clay: 16,
}

/** Card radius multiplier over the base. */
export const RADIUS_CARD_FACTOR = 1.25

/** Control radius multiplier over the base. */
export const RADIUS_CONTROL_FACTOR = 0.75

/** Hard bounds, mirrored by the registry (`--clay-radius` min/max). */
export const RADIUS_MIN = 0
export const RADIUS_MAX = 24

/** Spacing multipliers. Never applied to font size (rule 3). */
export const DENSITY_MULTIPLIER: Record<Density, number> = {
  compact: 0.8,
  comfortable: 1,
  spacious: 1.25,
}

/** Base bento gap in rem, matching `--bento-gap: 0.75rem` in globals.css. */
export const BENTO_GAP_BASE_REM = 0.75

/** Elevation styles, weakest first. */
export const ELEVATION_STYLES: readonly Elevation[] = ['flat', 'subtle', 'layered']

/**
 * Radius values for a scale. Card and control radii both derive from the same
 * base so a theme cannot end up with a pill button on a square card.
 */
export function radiusValues(scale: RadiusScale): { card: number; control: number } {
  const base = RADIUS_BASE[scale]
  return {
    card: clampRadius(base * RADIUS_CARD_FACTOR),
    control: clampRadius(base * RADIUS_CONTROL_FACTOR),
  }
}

function clampRadius(value: number): number {
  return Math.min(RADIUS_MAX, Math.max(RADIUS_MIN, Math.round(value * 2) / 2))
}

/** Spacing multiplier for a density. */
export function densityMultiplier(density: Density): number {
  return DENSITY_MULTIPLIER[density]
}

/**
 * Shape tokens: radii, border width, the density-driven gap and the two
 * decorative surfaces whose look follows the mode.
 */
export function shapeTokens(shape: DesignShapeChoices, mode: 'light' | 'dark'): TokenMap {
  const radius = radiusValues(shape.radius)
  const gap = Math.round(BENTO_GAP_BASE_REM * densityMultiplier(shape.density) * 10000) / 10000
  return {
    '--clay-radius': `${radius.card}px`,
    '--clay-radius-sm': `${radius.control}px`,
    '--clay-border': '1px',
    '--bento-gap': `${gap}rem`,
    '--bento-sheen':
      mode === 'light'
        ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0) 55%)'
        : 'linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0) 45%)',
  }
}

/**
 * Shadow tokens for an elevation style. Alphas are fixed inside a narrow range
 * (rule 4) so a "layered" theme reads deep without turning into a dark halo.
 */
export function elevationTokens(elevation: Elevation, mode: 'light' | 'dark'): TokenMap {
  const ink = 'rgb(var(--shadow-rgb) / '
  const highlight = mode === 'light' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.06)'
  switch (elevation) {
    case 'flat':
      return {
        '--clay-shadow': 'none',
        '--clay-shadow-sm': 'none',
        '--clay-pressed': 'none',
      }
    case 'subtle':
      return {
        '--clay-shadow': `${ink}0.1) 0 1px 2px, ${ink}0.14) 0 6px 16px -10px`,
        '--clay-shadow-sm': `${ink}0.08) 0 1px 2px`,
        '--clay-pressed': `inset 0 1px 3px ${ink}0.18)`,
      }
    case 'layered':
      return {
        '--clay-shadow': `inset 0 1px 0 ${highlight}, ${ink}0.06) 0 1px 2px, ${ink}0.28) 0 14px 30px -18px`,
        '--clay-shadow-sm': `${ink}0.1) 0 1px 2px, ${ink}0.25) 0 4px 10px -6px`,
        '--clay-pressed': `inset 0 2px 4px ${ink}0.2)`,
      }
  }
}

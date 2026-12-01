/**
 * Text over covers and scenes: the scrim that keeps a 4.5:1 ratio (DSG-302).
 *
 * The scrim is not guessed. The background behind a text block is sampled from the rendered cover
 * as an 8 by 8 grid, the samples are averaged into one luminance, and the smallest scrim alpha that
 * reaches the target ratio is chosen. When no alpha up to 0.75 gets there, the text switches to the
 * theme's high-contrast pair instead of pushing the scrim darker.
 *
 * AS-BUILT: contrast math comes from `../design-tokens` (`relativeLuminance`, `contrastRatio`), the
 * same functions the token tests use, so a computed ratio here means what it means everywhere else.
 */
import { contrastRatio, relativeLuminance, type Rgb } from '../design-tokens'

/** Alpha ceiling for the scrim; past this the cover stops being visible (rule 1). */
export const SCRIM_MAX_ALPHA = 0.75
/** Alpha search granularity: 0.01 steps keep first paint stable across runs. */
export const SCRIM_ALPHA_STEP = 0.01
/** WCAG large text starts at 24 px, where the threshold drops to 3:1 (rule 6). */
export const LARGE_TEXT_PX = 24
/** Recompute debounce on cover, theme, text size and resize (rule 4). */
export const SCRIM_DEBOUNCE_MS = 150
/** Sample grid behind a text block: 8 by 8 (rule 2). */
export const COVER_SAMPLE_GRID = 8

export interface CoverSample {
  r: number
  g: number
  b: number
}

export interface ScrimOptions {
  /** Text colour as rendered. */
  foreground: Rgb
  /** Scrim colour: the theme's dark or light overlay. */
  scrim: Rgb
  /** Text size in px; 24 and above uses the 3:1 threshold. */
  fontSizePx?: number
  /** Explicit target ratio, overriding the size-derived one. */
  target?: number
}

export interface ScrimResult {
  /** Smallest passing alpha, 0 when the cover is already dark or light enough. */
  alpha: number
  /** Ratio at the chosen alpha. */
  ratio: number
  /** True when no alpha up to the ceiling passed and the high-contrast pair was used instead. */
  fallback: boolean
  /** Foreground to paint: the requested colour, or the high-contrast pair on fallback. */
  foreground: Rgb
}

/** Luminance of the region behind a text block: the average of its 8 by 8 samples (rule 2). */
export function averageLuminance(samples: readonly CoverSample[]): number {
  if (samples.length === 0) return 0
  const total = samples.reduce((sum, s) => sum + relativeLuminance({ r: s.r, g: s.g, b: s.b }), 0)
  return total / samples.length
}

/** A solid scrim at `alpha` over a background, per channel, the way CSS composites an overlay. */
export function compositeScrim(background: Rgb, scrim: Rgb, alpha: number): Rgb {
  const mix = (bg: number, sc: number) => bg * (1 - alpha) + sc * alpha
  return {
    r: mix(background.r, scrim.r),
    g: mix(background.g, scrim.g),
    b: mix(background.b, scrim.b),
  }
}

/** Target ratio for a text size: 3:1 at 24 px and above, 4.5:1 below (rule 6). */
export function targetRatio(fontSizePx: number): number {
  return fontSizePx >= LARGE_TEXT_PX ? 3 : 4.5
}

/**
 * The smallest alpha that reaches the target, or the high-contrast pair when none does.
 * `background` is the colour behind the text, already sampled and averaged.
 */
export function resolveScrim(background: Rgb, options: ScrimOptions): ScrimResult {
  const target = options.target ?? targetRatio(options.fontSizePx ?? 16)
  for (let step = 0; step * SCRIM_ALPHA_STEP <= SCRIM_MAX_ALPHA + 1e-9; step += 1) {
    const alpha = Number((step * SCRIM_ALPHA_STEP).toFixed(2))
    const ratio = contrastRatio(
      options.foreground,
      compositeScrim(background, options.scrim, alpha),
    )
    if (ratio >= target) return { alpha, ratio, fallback: false, foreground: options.foreground }
  }
  const dark = relativeLuminance(options.scrim) <= 0.18
  const fallbackForeground: Rgb = dark ? { r: 255, g: 255, b: 255 } : { r: 17, g: 17, b: 17 }
  const atCeiling = compositeScrim(background, options.scrim, SCRIM_MAX_ALPHA)
  return {
    alpha: SCRIM_MAX_ALPHA,
    ratio: contrastRatio(fallbackForeground, atCeiling),
    fallback: true,
    foreground: fallbackForeground,
  }
}

/** Cache key for the computed alpha: cover, theme and text size (rule 7, `pages.cover.scrim`). */
export function scrimCacheKey(input: {
  coverHash: string
  theme: string
  fontSizePx: number
}): string {
  return `${input.coverHash}:${input.theme}:${input.fontSizePx}`
}

/**
 * A stored alpha is reused only while it still passes; a cover swap or theme change invalidates it
 * instead of shipping a stale scrim to first paint.
 */
export function storedScrimStillValid(
  stored: number,
  background: Rgb,
  options: ScrimOptions,
): boolean {
  const target = options.target ?? targetRatio(options.fontSizePx ?? 16)
  const ratio = contrastRatio(options.foreground, compositeScrim(background, options.scrim, stored))
  return ratio >= target
}

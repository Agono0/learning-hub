/**
 * Learning HUB — adaptive scrim (AMB-002.3).
 *
 * The scene screen puts white text over whatever the background happens to be.
 * A fixed 60% black scrim is too weak over a pale gradient and needlessly dark
 * over a night scene, so the strength is computed from the background's own
 * luminance instead.
 *
 * Rule: white text at full strength needs a contrast ratio of at least 4.5:1
 * against the backdrop (WCAG AA for large text is 3:1, but the timer is thin
 * light type on a moving picture, so this holds the stricter one). Overlaying
 * black at alpha `a` scales the background luminance by `(1 - a)`:
 *
 *   1.05 / (L * (1 - a) + 0.05) >= 4.5   =>   a >= 1 - 0.1833 / L
 *
 * Anything we cannot measure — an image, a video, an embed, a generated
 * background whose colours come from a shader — reports the fixed fallback and
 * says so, so the caller can keep the old strength rather than guess.
 */
import type { SceneBackground } from './scene'

/** Result of measuring one background. */
export interface SceneScrim {
  /** Alpha at the top edge, 0..1. */
  from: number
  /** Alpha at the far edge; always 0 so the picture shows through. */
  to: number
  /** True when the background could not be measured and the fallback was used. */
  measured: boolean
}

/** Scrim used when the background has no measurable colour (was 0.6 fixed). */
export const SCRIM_FALLBACK = 0.6
/** Darkest scrim we will draw; past this the picture stops being the point. */
export const SCRIM_MAX = 0.85

/** Relative luminance of one channel, sRGB gamma (WCAG 2.x definition). */
function channelLuminance(value: number): number {
  const c = Math.max(0, Math.min(255, value)) / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/**
 * Parses a CSS colour to relative luminance, or null when it is not a form we
 * can measure (`#rgb`, `#rrggbb`, `rgb()`/`rgba()`). Named colours and `var()`
 * are deliberately not guessed.
 */
export function colorLuminance(color: string): number | null {
  const value = color.trim().toLowerCase()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(value)
  if (hex) {
    const raw = hex[1]!
    const full =
      raw.length === 3
        ? raw
            .split('')
            .map((c) => c + c)
            .join('')
        : raw
    const r = parseInt(full.slice(0, 2), 16)
    const g = parseInt(full.slice(2, 4), 16)
    const b = parseInt(full.slice(4, 6), 16)
    return (
      0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)
    )
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(value)
  if (rgb) {
    const parts = rgb[1]!
      .split(/[\s,/]+/)
      .filter(Boolean)
      .slice(0, 3)
      .map(Number)
    if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null
    const [r, g, b] = parts as [number, number, number]
    return (
      0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)
    )
  }
  return null
}

/** The brightest measurable luminance in a background, or null. */
export function backgroundLuminance(background: SceneBackground): number | null {
  switch (background.kind) {
    case 'color':
      return colorLuminance(background.value)
    case 'gradient': {
      const values = background.stops
        .map((stop) => colorLuminance(stop.color))
        .filter((v): v is number => v !== null)
      return values.length > 0 ? Math.max(...values) : null
    }
    case 'mesh': {
      const values = background.blobs
        .map((blob) => colorLuminance(blob.color))
        .filter((v): v is number => v !== null)
      return values.length > 0 ? Math.max(...values) : null
    }
    default:
      // image, generated, video, embed: no colour to measure.
      return null
  }
}

/**
 * Scrim strength for a background. The brightest stop decides, because the
 * text can sit over any part of the picture.
 */
export function scrimForBackground(background: SceneBackground): SceneScrim {
  const luminance = backgroundLuminance(background)
  if (luminance === null) {
    return { from: SCRIM_FALLBACK, to: 0, measured: false }
  }
  const needed = luminance <= 0.1833 ? 0 : 1 - 0.1833 / luminance
  return {
    from: Math.min(SCRIM_MAX, Math.max(0, Math.round(needed * 100) / 100)),
    to: 0,
    measured: true,
  }
}

/** CSS `rgba()` black at a given alpha, for the scrim gradient stops. */
export function scrimColor(alpha: number): string {
  return `rgba(0, 0, 0, ${Math.min(1, Math.max(0, alpha)).toFixed(2)})`
}

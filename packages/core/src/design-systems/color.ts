/**
 * Color helpers for the design-system layer.
 *
 * Everything a design system does with color is OKLab math: seeds are stored
 * in OKLCH (spec MKT-101 rule 4 — hue changes must not shift perceived
 * lightness), derivation mixes and nudges along the OKLab L axis, and the
 * contrast gate reads the same numbers WCAG does. The sRGB ↔ OKLab conversion
 * and the CSS value parser already live in `../design-tokens` (they back the
 * palette contrast lock), so this module is a thin, opinionated wrapper: it
 * adds OKLCH in/out, hex output and a bounded lightness nudge, and it never
 * re-implements the transfer functions.
 *
 * Invariant: every function here is pure and deterministic. Derivation output
 * must be byte-identical across runs and platforms (MKT-101 rule 3), so no
 * randomness, no locale-sensitive formatting, and no floats leaking into
 * strings without a fixed precision.
 */
import {
  contrastRatio,
  mixOklab,
  oklabToSrgb,
  parseColor,
  srgbToOklab,
  type OkLab,
  type Rgb,
} from '../design-tokens/index'

export type { OkLab, Rgb }
export { contrastRatio, parseColor }

/** Parse any supported CSS color; throw with the offending value otherwise. */
export function requireColor(value: string, vars: Record<string, string> = {}): Rgb {
  const rgb = parseColor(value, vars)
  if (!rgb) throw new Error(`not a color: ${value}`)
  return rgb
}

/** True when `value` parses as a color this layer can reason about. */
export function isColor(value: string): boolean {
  return parseColor(value) !== null
}

/** `#rrggbb` (alpha is dropped: tokens are opaque unless a mix made them soft). */
export function toHex(rgb: Rgb): string {
  const channel = (n: number) => {
    const v = Math.min(255, Math.max(0, Math.round(n)))
    return v.toString(16).padStart(2, '0')
  }
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`
}

/** `r g b` triplet, the format `--shadow-rgb` consumes (`rgb(var(--shadow-rgb) / a)`). */
export function toRgbTriplet(rgb: Rgb): string {
  const channel = (n: number) => String(Math.min(255, Math.max(0, Math.round(n))))
  return `${channel(rgb.r)} ${channel(rgb.g)} ${channel(rgb.b)}`
}

/** OKLab for any parsed color. */
export function toOklab(rgb: Rgb): OkLab {
  return srgbToOklab(rgb)
}

/**
 * OKLCH for a color: `{ l, c, h }` with h in degrees 0–360. Chroma is the
 * Euclidean distance in the a/b plane and hue is its angle, which is what
 * makes an OKLCH seed edit feel linear to the author.
 */
export function toOklch(rgb: Rgb): { l: number; c: number; h: number } {
  const [l, a, b] = toOklab(rgb)
  const c = Math.hypot(a, b)
  let h = (Math.atan2(b, a) * 180) / Math.PI
  if (h < 0) h += 360
  return { l, c, h }
}

/** OKLCH → sRGB (out-of-gamut values are clamped channel-wise by oklabToSrgb). */
export function fromOklch(l: number, c: number, h: number): Rgb {
  const rad = (h * Math.PI) / 180
  return oklabToSrgb([l, c * Math.cos(rad), c * Math.sin(rad)])
}

/** Canonical OKLCH string with fixed precision (deterministic output). */
export function formatOklch(rgb: Rgb): string {
  const { l, c, h } = toOklch(rgb)
  return `oklch(${round(l, 4)} ${round(c, 4)} ${round(h, 2)})`
}

/** Mix `a` into `b` by `t` (0 = all b, 1 = all a) in OKLab. */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return mixOklab(a, b, t, 1 - t)
}

/** Mix a color toward white (`t` 0–1). */
export function lighten(rgb: Rgb, t: number): Rgb {
  return mix({ r: 255, g: 255, b: 255, a: 1 }, rgb, t)
}

/** Mix a color toward black (`t` 0–1). */
export function darken(rgb: Rgb, t: number): Rgb {
  return mix({ r: 0, g: 0, b: 0, a: 1 }, rgb, t)
}

/**
 * Move a color along the OKLab lightness axis by `delta` (−1…1), keeping
 * chroma and hue. This is the only adjustment the auto-fix is allowed to make:
 * it preserves the author's hue (so a theme still looks like itself) and it is
 * monotonic in perceived lightness, which is what WCAG measures.
 */
export function shiftLightness(rgb: Rgb, delta: number): Rgb {
  const [l, a, b] = toOklab(rgb)
  return oklabToSrgb([clamp(l + delta, 0, 1), a, b])
}

/** OKLab lightness of a color, 0–1. */
export function lightness(rgb: Rgb): number {
  return toOklab(rgb)[0]
}

/**
 * Perceptual distance between two colors (OKLab ΔE, 0 = identical). Used by
 * the built-in palette port test to report how far a seed-derived token sits
 * from the hand-tuned value, and by the update diff (MKT-024.2) later.
 */
export function deltaE(a: Rgb, b: Rgb): number {
  const [l1, a1, b1] = toOklab(a)
  const [l2, a2, b2] = toOklab(b)
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2)
}

/**
 * Composite `fg` over `bg` the way the browser paints a translucent token
 * (`--danger-soft` is a 15% mix over whatever sits behind it). Contrast must be
 * measured on the painted result, never on the raw value.
 */
export function compositeOver(fg: Rgb, bg: Rgb): Rgb {
  const alpha = fg.a ?? 1
  if (alpha >= 1) return fg
  return {
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 1,
  }
}

/** Round to `digits` decimals without trailing zeros (stable string output). */
export function round(value: number, digits: number): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

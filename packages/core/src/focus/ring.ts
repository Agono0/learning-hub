/**
 * @file ring.ts
 * @description One focus ring, stated once (spec 16, TRF-005).
 *
 * The global rule in `globals.css` is `:where(...)`, which means zero specificity, which means
 * any utility a component passes wins. That is why `outline-none` is a real hazard here and not
 * a style preference: one class removes the ring for every keyboard user, and nothing fails.
 *
 * So this module holds the ring as data and a classifier for the hazard, and the audit it
 * produces is a ratchet: the count of controls that remove the outline without replacing it can
 * only go down.
 */

/** The ring's shape, in the terms both the CSS and a test can assert. */
export interface RingSpec {
  widthPx: number
  offsetPx: number
  /** The CSS variable the colour comes from, so a theme change moves the ring with it. */
  colorVar: string
}

/** The default ring: 2px, 2px gap, the accent text step. */
export const RING: RingSpec = { widthPx: 2, offsetPx: 2, colorVar: '--ac-text' }

/** e-ink and forced-colors get a thicker, system-coloured ring (TRF-005 rule 7). */
export const RING_FORCED_COLORS: RingSpec = { widthPx: 3, offsetPx: 2, colorVar: 'CanvasText' }

export type SurfaceMode = 'light' | 'dark' | 'eink' | 'forced-colors'

/** The ring for a surface mode. Only e-ink and forced colors differ. */
export function ringFor(mode: SurfaceMode): RingSpec {
  return mode === 'eink' || mode === 'forced-colors' ? RING_FORCED_COLORS : RING
}

/** The CSS declaration a rule should carry for a mode, as a string a test can compare. */
export function ringDeclaration(mode: SurfaceMode): string {
  const ring = ringFor(mode)
  return `outline: ${ring.widthPx}px solid var(${ring.colorVar}); outline-offset: ${ring.offsetPx}px;`
}

/** How a line of component source treats the outline. */
export type OutlineTreatment = 'none' | 'removed-with-ring' | 'removed-without-ring'

/**
 * Classify one line of source.
 *
 * A line that removes the outline and also draws a ring is fine: the replacement is the ring.
 * A line that removes it and draws nothing is the hazard, and the count of those is the ratchet.
 */
export function classifyOutline(line: string): OutlineTreatment {
  const removes =
    /outline-none|outline-0|focus:outline-none|focus-visible:outline-none|focus:outline-0/.test(
      line,
    )
  if (!removes) return 'none'
  const replaces =
    /ring-\d|ring-\(|focus-visible:ring|focus:ring|shadow-\[|outline-\[|focus-visible:outline-\[/.test(
      line,
    )
  return replaces ? 'removed-with-ring' : 'removed-without-ring'
}

export interface OutlineAudit {
  total: number
  removedWithRing: number
  removedWithoutRing: number
  /** The offending lines, as `file:line`, so a reviewer can open them. */
  offenders: string[]
}

/**
 * Audit a set of sources. Each entry is `[path, text]`, and the audit is by line, which is what
 * the spec's own baseline was counted by; a line that spans several classes is one line.
 */
export function auditOutlineRemovals(sources: readonly [string, string][]): OutlineAudit {
  let removedWithRing = 0
  let removedWithoutRing = 0
  const offenders: string[] = []
  for (const [path, text] of sources) {
    text.split('\n').forEach((line, index) => {
      const treatment = classifyOutline(line)
      if (treatment === 'removed-with-ring') removedWithRing += 1
      if (treatment === 'removed-without-ring') {
        removedWithoutRing += 1
        offenders.push(`${path}:${index + 1}`)
      }
    })
  }
  return {
    total: removedWithRing + removedWithoutRing,
    removedWithRing,
    removedWithoutRing,
    offenders,
  }
}

/**
 * Contrast between the ring colour and its background must be at least 3:1 (TRF-005 rule 4).
 * Takes two sRGB colours as `[r, g, b]` in 0..255 so a test can pass measured values.
 */
export function ringContrast(
  ring: [number, number, number],
  surface: [number, number, number],
): number {
  const luminance = (rgb: [number, number, number]) => {
    const channel = (value: number) => {
      const c = value / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
  }
  const a = luminance(ring)
  const b = luminance(surface)
  const [light, dark] = a > b ? [a, b] : [b, a]
  return (light + 0.05) / (dark + 0.05)
}

/** The minimum contrast a focus ring must clear. */
export const RING_MIN_CONTRAST = 3

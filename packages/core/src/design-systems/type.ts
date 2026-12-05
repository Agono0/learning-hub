/**
 * Type tokens for a design system (spec MKT-104).
 *
 * A design names font *keys* from the bundled registry, plus one modular scale
 * and a body size. From those it gets:
 *
 * - `--theme-display`, `--theme-font-body`, `--theme-font-mono`,
 *   `--theme-font-arabic`: `var(--font-*)` references, never family strings and
 *   never URLs (MKT-104 rules 1-2). `globals.css` already reads
 *   `--theme-display` with a fallback, so applying a design restyles headings
 *   without touching the stylesheet.
 * - `--theme-type-scale`, `--theme-body-size` and four heading sizes computed
 *   from them, so a page cannot set a heading size independently and end up
 *   with a scale that has nothing to do with the body text (rule 3).
 *
 * Weights are not emitted: they are fixed at the four bundled weights (rule 4),
 * which keeps the font payload small and makes the pairing predictable.
 */
import { fontCssVar, fontSpec, type FontPairing } from '../fonts/registry'
import type { DesignTypeChoices, TokenMap } from './schema'

/** Heading exponents over the body size: h1 = body × scale⁴ … h4 = body × scale¹. */
export const HEADING_EXPONENTS = [4, 3, 2, 1] as const

/** Body size bounds, mirrored by the registry (`--theme-body-size`). */
export const BODY_SIZE_MIN = 14
export const BODY_SIZE_MAX = 22

/** Compute the four heading sizes in px for a body size and scale. */
export function headingSizes(bodySize: number, scale: number): number[] {
  return HEADING_EXPONENTS.map((exponent) => Math.round(bodySize * scale ** exponent))
}

/**
 * Type tokens for the choices in a document. Unknown font keys fall back to the
 * default face rather than throwing: stored data outlives the registry
 * (MKT-104 rule 1 keeps the key on save, the app keeps rendering).
 */
export function typeTokens(type: DesignTypeChoices): TokenMap {
  const ref = (key: string, fallback: string): string => fontCssVar(key) ?? fallback
  const arabicFallback = fontCssVar('arabic-sans') ?? 'var(--font-body)'
  const [h1, h2, h3, h4] = headingSizes(type.bodySize, type.scale)
  return {
    '--theme-display': ref(type.display, 'var(--font-heading)'),
    '--theme-font-body': ref(type.body, 'var(--font-body)'),
    '--theme-font-mono': ref(type.mono, 'var(--font-mono)'),
    '--theme-font-arabic': ref(type.arabicBody, arabicFallback),
    '--theme-type-scale': String(type.scale),
    '--theme-body-size': `${type.bodySize}px`,
    '--theme-h1-size': `${h1}px`,
    '--theme-h2-size': `${h2}px`,
    '--theme-h3-size': `${h3}px`,
    '--theme-h4-size': `${h4}px`,
  }
}

/** The font keys a pairing implies, for the editor's "needs these faces" line. */
export function pairingFontKeys(pairing: FontPairing): string[] {
  const keys = [
    pairing.display,
    pairing.body,
    pairing.mono,
    pairing.arabicDisplay,
    pairing.arabicBody,
  ]
  return [...new Set(keys)].filter((key) => fontSpec(key) !== undefined)
}

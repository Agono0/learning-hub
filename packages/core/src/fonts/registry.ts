/**
 * Bundled font registry (spec MKT-004, MKT-104).
 *
 * A design system references a font *key*, never a family string and never a
 * URL: remote font loading is a privacy leak (the request tells a third party
 * who is reading what) and a speed cost, so v1 ships only faces that next/font
 * self-hosts at build time (see `apps/web/app/layout.tsx`).
 *
 * Every entry carries its license so CI can assert the set stays on the
 * open-license allowlist (MKT-004 acceptance 1), and every Latin face names an
 * Arabic counterpart — Arabic text must never fall back to tofu (MKT-104 rule 2).
 *
 * The registry is pure data: no React, no DOM, so the worker can validate a
 * published design with the same keys the client renders with.
 */

/** Stable font identifiers. Renaming one is a deprecation, never an in-place rename. */
export type FontKey = 'sans' | 'heading' | 'serif' | 'mono' | 'arabic-naskh' | 'arabic-sans'

export type FontScript = 'latin' | 'arabic'

/** Licenses we accept for a bundled face (MKT-004 acceptance 1). */
export const FONT_LICENSE_ALLOWLIST = ['OFL-1.1', 'Apache-2.0', 'MIT'] as const
export type FontLicense = (typeof FONT_LICENSE_ALLOWLIST)[number]

/** The four weights the app loads; anything else would grow the bundle. */
export const FONT_WEIGHTS = [400, 500, 600, 700] as const
export type FontWeight = (typeof FONT_WEIGHTS)[number]

export interface FontSpec {
  key: FontKey
  /** Human label, untranslated brand name of the typeface. */
  label: string
  script: FontScript
  /** The CSS variable next/font (or globals.css) defines for this face. */
  cssVar: string
  /** Weights actually shipped for this face. */
  weights: readonly FontWeight[]
  license: FontLicense
  /** Where the face comes from, for the credits file and CI check. */
  source: string
  /** Arabic counterpart for a Latin face (MKT-104 rule 2); `null` for Arabic faces. */
  arabicCounterpart: FontKey | null
}

/**
 * The bundled set. `sans`, `heading` and `serif` are the three faces
 * `layout.tsx` already self-hosts; the two Arabic faces are the pairing
 * counterparts MKT-104 requires.
 */
export const FONT_REGISTRY: readonly FontSpec[] = [
  {
    key: 'sans',
    label: 'Inter',
    script: 'latin',
    cssVar: 'var(--font-body)',
    weights: [400, 500, 600, 700],
    license: 'OFL-1.1',
    source: 'next/font/google (self-hosted at build time)',
    arabicCounterpart: 'arabic-sans',
  },
  {
    key: 'heading',
    label: 'Sora',
    script: 'latin',
    cssVar: 'var(--font-heading)',
    weights: [500, 600, 700],
    license: 'OFL-1.1',
    source: 'next/font/google (self-hosted at build time)',
    arabicCounterpart: 'arabic-sans',
  },
  {
    key: 'serif',
    label: 'Newsreader',
    script: 'latin',
    cssVar: 'var(--font-serif)',
    weights: [400, 500, 600],
    license: 'OFL-1.1',
    source: 'next/font/google (self-hosted at build time)',
    arabicCounterpart: 'arabic-naskh',
  },
  {
    key: 'mono',
    label: 'System mono',
    script: 'latin',
    cssVar: 'var(--font-mono)',
    weights: [400, 500, 600, 700],
    license: 'MIT',
    source: 'system stack declared in globals.css (no download)',
    arabicCounterpart: 'arabic-sans',
  },
  {
    key: 'arabic-naskh',
    label: 'Noto Naskh Arabic',
    script: 'arabic',
    cssVar: 'var(--font-arabic-naskh)',
    weights: [400, 500, 600, 700],
    license: 'OFL-1.1',
    source: 'next/font/google (self-hosted at build time)',
    arabicCounterpart: null,
  },
  {
    key: 'arabic-sans',
    label: 'IBM Plex Sans Arabic',
    script: 'arabic',
    cssVar: 'var(--font-arabic-sans)',
    weights: [400, 500, 600, 700],
    license: 'OFL-1.1',
    source: 'next/font/google (self-hosted at build time)',
    arabicCounterpart: null,
  },
]

/** Every font key, for validation and the editor's pickers. */
export const FONT_KEYS: readonly FontKey[] = FONT_REGISTRY.map((font) => font.key)

/** Latin keys a design may name for display/body/mono. */
export const LATIN_FONT_KEYS: readonly FontKey[] = FONT_REGISTRY.filter(
  (font) => font.script === 'latin',
).map((font) => font.key)

/** Arabic keys a design may name for the Arabic counterparts. */
export const ARABIC_FONT_KEYS: readonly FontKey[] = FONT_REGISTRY.filter(
  (font) => font.script === 'arabic',
).map((font) => font.key)

export function fontSpec(key: string): FontSpec | undefined {
  return FONT_REGISTRY.find((font) => font.key === key)
}

export function isFontKey(key: string): key is FontKey {
  return FONT_KEYS.includes(key as FontKey)
}

/** CSS variable reference for a key; `undefined` for an unknown key. */
export function fontCssVar(key: string): string | undefined {
  return fontSpec(key)?.cssVar
}

/**
 * A named Latin pairing plus the Arabic faces it pairs with (MKT-004.3,
 * DSG-201.1). Pages and designs pick a pairing id, never individual faces, so
 * an Arabic counterpart can never be forgotten.
 */
export interface FontPairing {
  id: string
  label: string
  display: FontKey
  body: FontKey
  mono: FontKey
  arabicDisplay: FontKey
  arabicBody: FontKey
}

export const FONT_PAIRINGS: readonly FontPairing[] = [
  {
    id: 'editorial',
    label: 'Editorial serif with humanist sans',
    display: 'serif',
    body: 'sans',
    mono: 'mono',
    arabicDisplay: 'arabic-naskh',
    arabicBody: 'arabic-sans',
  },
  {
    id: 'geometric',
    label: 'Geometric headings with neutral body',
    display: 'heading',
    body: 'sans',
    mono: 'mono',
    arabicDisplay: 'arabic-sans',
    arabicBody: 'arabic-sans',
  },
  {
    id: 'quiet',
    label: 'One family throughout',
    display: 'sans',
    body: 'sans',
    mono: 'mono',
    arabicDisplay: 'arabic-sans',
    arabicBody: 'arabic-sans',
  },
]

export function fontPairing(id: string): FontPairing | undefined {
  return FONT_PAIRINGS.find((pairing) => pairing.id === id)
}

/**
 * The weights a pairing needs loaded: only the ones its faces actually ship,
 * so a page with no headings does not pull the display face's weights
 * (DSG-201 rule 6).
 */
export function pairingWeights(pairing: FontPairing): { key: FontKey; weight: FontWeight }[] {
  const out: { key: FontKey; weight: FontWeight }[] = []
  for (const key of new Set([pairing.display, pairing.body, pairing.mono])) {
    const spec = fontSpec(key)
    if (!spec) continue
    for (const weight of spec.weights) out.push({ key, weight })
  }
  return out
}

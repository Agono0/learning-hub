'use client'

import { usePageTheme, type PageTheme } from '@/lib/use-page-theme'

/**
 * The ink palette: one place, both modes.
 *
 * There were two of these. `InkPad` carried six hexes and `VectorInkPad` carried a different six,
 * and neither followed the theme: the older pad's default pen was `#e2e8f0`, a light-mode value for
 * a surface that is dark, and the vector pad's slate pen was `#64748b`, a dark-mode value for a
 * surface that is light. Two lists that disagree cannot both be right, and nothing noticed because
 * a pen colour is painted outside CSS.
 *
 * Why hex pairs here rather than `--ink-*` custom properties in `globals.css`: an ink colour is read
 * by canvas 2D (`ctx.strokeStyle`), which cannot resolve a custom property, and by an SVG `stroke`
 * that gets serialised into an exported file with no stylesheet attached. A token would have to be
 * resolved by hand at every one of those points anyway, so the values live where they can be read,
 * and the two pads read them from here instead of keeping a copy.
 *
 * Every value clears 3 to 1 against the surface it is drawn on - the floor for a non-text mark
 * (WCAG 1.4.11) - and `apps/web/tests/ink-palette.test.ts` measures it rather than trusting this
 * comment. The default is the strongest pair in both modes, because it is the pen most marks are
 * made with.
 */
export interface InkColour {
  /** Stable key: the label and the values can change, a stored choice refers to this. */
  key: string
  /** What the picker calls it. */
  label: string
  /** On a light surface. */
  light: string
  /** On a dark surface. */
  dark: string
}

export const INK_PALETTE: readonly InkColour[] = [
  { key: 'default', label: 'Default', light: '#1e293b', dark: '#e2e8f0' },
  { key: 'indigo', label: 'Indigo', light: '#4f46e5', dark: '#818cf8' },
  { key: 'sky', label: 'Sky', light: '#0284c7', dark: '#38bdf8' },
  { key: 'emerald', label: 'Emerald', light: '#059669', dark: '#34d399' },
  { key: 'amber', label: 'Amber', light: '#b45309', dark: '#fbbf24' },
  { key: 'rose', label: 'Rose', light: '#e11d48', dark: '#f87171' },
  { key: 'slate', label: 'Slate', light: '#475569', dark: '#94a3b8' },
]

/** A palette key. `string` rather than the literal union, because a stored choice may name
 * a key this build no longer has, and that has to resolve to the default pen, not crash a pad. */
export type InkKey = string

/** The pen a pad opens with. */
export const DEFAULT_INK_KEY = 'default'

/** One pen's value for a surface of that theme. An unknown key falls back to the default pen. */
export function inkValue(key: InkKey, theme: PageTheme): string {
  const entry = INK_PALETTE.find((c) => c.key === key) ?? INK_PALETTE[0]!
  return theme === 'dark' ? entry.dark : entry.light
}

/** The whole palette resolved for one surface theme, in picker order. */
export function inkColours(theme: PageTheme): Array<{ key: string; label: string; value: string }> {
  return INK_PALETTE.map((c) => ({
    key: c.key,
    label: c.label,
    value: theme === 'dark' ? c.dark : c.light,
  }))
}

/**
 * The same pen on a surface of the other theme.
 *
 * A colour that is in the palette comes back as its twin, so flipping the theme keeps the pen a
 * person chose instead of silently changing it. A colour that is not in the palette - a document's
 * own preset, an imported stroke - is returned untouched: it was not ours to reinterpret.
 */
export function inkCounterpart(value: string, theme: PageTheme): string {
  const entry = INK_PALETTE.find((c) => c.light === value || c.dark === value)
  if (!entry) return value
  return theme === 'dark' ? entry.dark : entry.light
}

/** The palette resolved for the page's own theme. */
export function useInkPalette(): Array<{ key: string; label: string; value: string }> {
  return inkColours(usePageTheme())
}

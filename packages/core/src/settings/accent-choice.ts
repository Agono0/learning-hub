/**
 * The app accent colour (THM-003).
 *
 * One accent, applied to interactive highlights and nothing else. The palette
 * still owns text: `--ac-strong` feeds `--ac-text` (globals.css mixes it toward
 * black for readable accent text), so overriding `--ac-strong` would change text
 * colours, which rule 3 forbids. What this setting overrides is
 * `--color-hub-accent`, the token buttons, bars, rings and progress fills read.
 *
 * Presets are the app's own steps (`PAGE_ACCENT_STEPS`), not a new list: they are
 * already the colours the product uses for accents, so a preset cannot drift from
 * what the interface already ships.
 *
 * A custom value is validated live against both surfaces the app paints on, and
 * the failing ratio is returned so the UI can show it rather than just refusing.
 */

import { CONTRAST_THRESHOLDS, checkWcagContrast } from '../a11y/wcag'
import { PAGE_ACCENT_STEPS, contrastRatio as hexContrastRatio } from '../pages/accent'

/** The two surfaces a chosen accent has to read against: the lightest and darkest the app ships. */
export const ACCENT_SURFACES = {
  /** Atelier page background, the lightest surface in the palette set. */
  light: '#faf9f5',
  /** Midnight sunken surface, the darkest in the palette set. */
  dark: '#090a16',
} as const

/**
 * The accent paints interactive highlights (rings, bars, progress fills), never
 * text, so SC 1.4.11 applies: 3:1 at both AA and AAA, via the repo's own
 * `checkWcagContrast(..., { isUiComponent: true })`. Measured: the app's own
 * default indigo `#4f46e5` reaches 5.97 on the light surface and 3.13 on the dark
 * one, so a 4.5 floor would fail the accent the product already ships.
 */
export const ACCENT_MIN_RATIO = CONTRAST_THRESHOLDS.AA_UI_COMPONENT

export interface AccentPreset {
  id: string
  value: string
  /** Catalog key for the preset's name. */
  labelKey: string
}

/**
 * The presets offered, derived from the steps the product already ships and
 * filtered to the ones that clear the floor on both surfaces (rule 1). Filtering
 * rather than inventing: a step that does not read on the dark surface is left
 * out with its measured ratio, and the palette owner decides whether it gets a
 * dark-surface step.
 */
export const ACCENT_PRESETS: readonly AccentPreset[] = PAGE_ACCENT_STEPS.filter(
  (step) => checkAccent(step.value).passes,
).map((step) => ({
  id: step.name,
  value: step.value,
  labelKey: `settings.appearance.accent.option.${step.name}`,
}))

/** The shipped steps left out of the picker, with the measurement that kept them out. */
export const ACCENT_EXCLUDED = PAGE_ACCENT_STEPS.filter(
  (step) => !checkAccent(step.value).passes,
).map((step) => ({ ...checkAccent(step.value), id: step.name, value: step.value }))

export const DEFAULT_ACCENT_ID = 'indigo'

export function accentPreset(id: unknown): AccentPreset | null {
  return ACCENT_PRESETS.find((p) => p.id === id) ?? null
}

/** True for a six-digit hex colour, with or without the hash. */
export function isHexColour(value: unknown): value is string {
  return typeof value === 'string' && /^#?[0-9a-f]{6}$/i.test(value.trim())
}

/** Normalise a hex colour to `#rrggbb`, or null when it is not one. */
export function normalizeAccent(value: unknown): string | null {
  if (!isHexColour(value)) return null
  return `#${value.trim().replace('#', '').toLowerCase()}`
}

export interface AccentCheck {
  /** The colour as it would be stored, or null when the input is not a colour. */
  value: string | null
  /** Ratio against the light surface, to two places. */
  light: number
  /** Ratio against the dark surface, to two places. */
  dark: number
  /** The lower of the two, which is what decides. */
  worst: number
  required: number
  passes: boolean
}

/** Measure a colour against both surfaces. An unreadable value fails with ratio 0. */
export function checkAccent(value: unknown, required: number = ACCENT_MIN_RATIO): AccentCheck {
  const normal = normalizeAccent(value)
  if (!normal) return { value: null, light: 0, dark: 0, worst: 0, required, passes: false }
  const light = Math.round(hexContrastRatio(normal, ACCENT_SURFACES.light) * 100) / 100
  const dark = Math.round(hexContrastRatio(normal, ACCENT_SURFACES.dark) * 100) / 100
  const worst = Math.min(light, dark)
  return {
    value: normal,
    light,
    dark,
    worst,
    required,
    passes: checkWcagContrast(worst, 'AA', { isUiComponent: true }) && worst >= required,
  }
}

/** Every preset measured, which is what the picker shows next to each swatch. */
export function checkPresets(
  required: number = ACCENT_MIN_RATIO,
): Array<AccentCheck & { id: string }> {
  return ACCENT_PRESETS.map((preset) => ({ id: preset.id, ...checkAccent(preset.value, required) }))
}

/** The one custom property a chosen accent writes. */
export const ACCENT_PROPERTY = '--color-hub-accent'

/** What to write on `<html>` for a stored value: a preset id, a passing hex colour, or nothing. */
export function accentPropertyValue(stored: unknown): string | null {
  const preset = accentPreset(stored)
  if (preset) return preset.value
  const normal = normalizeAccent(stored)
  return normal && checkAccent(normal).passes ? normal : null
}

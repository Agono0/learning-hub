/**
 * The mode a palette opens in, and how a stored preference combines with it.
 *
 * The app had one answer for everybody: nothing stored meant dark. That is why a palette whose
 * character is cream and clay (Atelier) still rendered as a dark app - a palette could carry its
 * accent and its dark surfaces, but it had no way to say "I am a light palette". The mode now comes
 * from the palette when nothing is stored, and a stored choice still wins for every palette, because
 * someone who chose dark chose it once and meant it.
 *
 * This lives beside `palettes.ts` rather than inside `palettes.json` on purpose: that file is emitted
 * into CSS token blocks, and a mode is not a token. `tests/theme-palettes.test.ts` fails when this
 * map and the JSON's `modes` disagree, so the two cannot drift.
 */
import {
  normalizeThemePreference,
  type ThemePreference,
} from '@learning-hub/core/platform-calm-sensory/index'

/** What a palette can be: a palette is neither `system`, `schedule` nor `e-ink`. */
export type PaletteMode = 'light' | 'dark'

/** The palette a fresh install starts with, and the one whose mode is the last fallback. */
export const DEFAULT_PALETTE_ID = 'atelier'

/** The mode each palette opens in. Mirrors `modes` in `src/ui/theme/palettes.json`. */
export const PALETTE_MODES: Readonly<Record<string, PaletteMode>> = {
  calm: 'dark',
  forest: 'dark',
  ocean: 'dark',
  sunset: 'dark',
  blossom: 'dark',
  midnight: 'dark',
  atelier: 'light',
}

/** The mode for a palette id. An id nobody knows gets the default palette's mode, not a guess. */
export function paletteMode(id: string | null | undefined): PaletteMode {
  const known = id ? PALETTE_MODES[id] : undefined
  return known ?? PALETTE_MODES[DEFAULT_PALETTE_ID] ?? 'dark'
}

/**
 * The preference to apply before first paint.
 *
 * Nothing stored means the palette decides. Anything stored goes through core's own normalizer, so a
 * chosen `light`, `dark`, `system`, `e-ink` or `schedule` passes through untouched and junk still
 * falls back to the shipped default (dark) exactly as it did before.
 */
export function initialThemeChoice(
  storedTheme: string | null | undefined,
  storedPalette: string | null | undefined,
): ThemePreference {
  if (storedTheme === null || storedTheme === undefined || storedTheme === '')
    return paletteMode(storedPalette)
  return normalizeThemePreference(storedTheme)
}

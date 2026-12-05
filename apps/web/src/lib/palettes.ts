/**
 * The colour palettes, in one place.
 *
 * These ids are the picker's list, the ids the contrast lock iterates, and the
 * `data-theme` values in `globals.css`. They used to live in two lists kept in
 * step by hand, which is how a palette can be added to the picker and silently
 * miss the contrast lock (SET-014). One exported list, and a test that every id
 * has a token block, is the version that cannot drift.
 */

export type PaletteId = 'atelier' | 'calm' | 'forest' | 'ocean' | 'sunset' | 'blossom' | 'midnight'

/** Palette a fresh install starts with. Stored choices are never overridden. */
export const DEFAULT_PALETTE: PaletteId = 'atelier'

export const PALETTES: Array<{ id: PaletteId; label: string; swatch: string[] }> = [
  { id: 'atelier', label: 'Atelier', swatch: ['#faf9f5', '#efe9de', '#cc785c', '#181715'] },
  { id: 'calm', label: 'Calm', swatch: ['#f6f8f5', '#7c8f84', '#56735f', '#0e120f'] },
  { id: 'forest', label: 'Forest', swatch: ['#f3f8f1', '#6f9b6a', '#3f7d46', '#0d130c'] },
  { id: 'ocean', label: 'Ocean', swatch: ['#f2f7fa', '#6f93b8', '#2f6ea3', '#0c1116'] },
  { id: 'sunset', label: 'Sunset', swatch: ['#faf5f0', '#c2916b', '#b45f2d', '#14100c'] },
  { id: 'blossom', label: 'Blossom', swatch: ['#faf4f7', '#c48ea4', '#b04a72', '#130e12'] },
  { id: 'midnight', label: 'Midnight', swatch: ['#f4f4f8', '#8b8fc0', '#6355c7', '#0d0d14'] },
]

/** The picker's ids, derived, so nothing has to restate them. */
export const PALETTE_IDS: readonly PaletteId[] = PALETTES.map((p) => p.id)

export function normalizePalette(raw: string | null | undefined): PaletteId {
  return PALETTES.some((p) => p.id === raw) ? (raw as PaletteId) : DEFAULT_PALETTE
}

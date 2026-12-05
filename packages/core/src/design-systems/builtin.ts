/**
 * Built-in palettes as design documents (spec MKT-011, MKT-002.4).
 *
 * The editor's "start from any built-in theme" and the marketplace's preview
 * both need a palette as data. These are the seven palettes the app already
 * ships, expressed as seeds plus overrides, so:
 *
 * - a user can open one, change a seed and keep everything else;
 * - exporting a built-in design reproduces the palette byte for byte;
 * - the built-in list in Settings and the design library are the same list, so
 *   there is never a palette you can pick in one place and not the other.
 *
 * They are read-only in the library: duplicating one creates a local design with
 * a fresh id (MKT-011.2).
 */
import { BUILTIN_PALETTES } from './builtin-data'
import {
  DERIVATION_VERSION,
  DESIGN_DOC_VERSION,
  type DesignSystem,
  type DesignTypeChoices,
} from './schema'

/** Per-palette type and shape choices that match what the CSS already does. */
const PALETTE_STYLE: Record<
  string,
  { display: DesignTypeChoices['display']; radius: DesignSystem['shape']['radius'] }
> = {
  // Atelier is the editorial palette: serif headings, tighter radii (14/8px).
  'builtin-atelier': { display: 'serif', radius: 'round' },
}

/** Default type choices for a built-in palette. */
function typeFor(id: string): DesignTypeChoices {
  return {
    display: PALETTE_STYLE[id]?.display ?? 'heading',
    body: 'sans',
    mono: 'mono',
    arabicDisplay: 'arabic-sans',
    arabicBody: 'arabic-sans',
    scale: 1.25,
    bodySize: 16,
  }
}

/** The built-in palettes as complete, validated design documents. */
export const BUILTIN_DESIGNS: readonly DesignSystem[] = BUILTIN_PALETTES.map((palette) => ({
  v: DESIGN_DOC_VERSION,
  id: palette.id,
  name: palette.label,
  author: 'Learning HUB',
  license: 'cc0',
  description: `Built-in ${palette.label} palette.`,
  tags: ['builtin'],
  seeds: palette.seeds,
  overrides: palette.overrides,
  type: typeFor(palette.id),
  shape: {
    radius: PALETTE_STYLE[palette.id]?.radius ?? 'clay',
    density: 'comfortable',
    elevation: 'layered',
  },
  motion: { style: 'calm' },
  derivationVersion: DERIVATION_VERSION,
}))

/** Ids of the built-in designs; read-only in the library. */
export const BUILTIN_DESIGN_IDS: readonly string[] = BUILTIN_DESIGNS.map((design) => design.id)

export function isBuiltinDesignId(id: string): boolean {
  return BUILTIN_DESIGN_IDS.includes(id)
}

export function builtinDesign(id: string): DesignSystem | undefined {
  return BUILTIN_DESIGNS.find((design) => design.id === id)
}

/**
 * A built-in palette as a starting point for a new design: fresh id, fresh
 * name, everything else copied (MKT-010.7 "duplicate").
 */
export function startFromBuiltin(
  id: string,
  newId: string,
  name: string,
): DesignSystem | undefined {
  const source = builtinDesign(id)
  if (!source) return undefined
  return {
    ...source,
    id: newId,
    name,
    author: '',
    description: undefined,
    tags: [],
    overrides: {
      light: { ...(source.overrides?.light ?? {}) },
      dark: { ...(source.overrides?.dark ?? {}) },
    },
  }
}

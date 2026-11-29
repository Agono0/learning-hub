/**
 * Hotkey presets: named sets of overrides a user can apply in one click.
 *
 * A preset is just a `KeymapOverrides` object, so applying one replaces the
 * user's overrides and everything stays remappable afterwards. `default`
 * clears overrides. `minimal` removes every default (a blank slate for people
 * who only want hotkeys they chose). `obsidian` mirrors the layout Obsidian
 * users know where it maps to a command we have.
 */
import type { CommandDefinition } from './registry'
import type { KeymapOverrides } from './keymap'
import { pruneOverrides } from './keymap'

export type PresetId = 'default' | 'obsidian' | 'minimal'

export interface HotkeyPreset {
  id: PresetId
  /** i18n key for the visible name. */
  nameKey: string
  /** i18n key for a one-line description. */
  descriptionKey: string
  /** Build overrides for the given definitions. */
  build(defs: readonly CommandDefinition[]): KeymapOverrides
}

const OBSIDIAN: KeymapOverrides = {
  'notes.quick-switcher.open': 'mod+o',
  'notes.create': 'mod+alt+n',
  'notes.daily.open': 'mod+shift+d',
  'notes.graph.open': 'mod+g',
  'notes.search.vault': 'mod+shift+f',
  'notes.search.in-note': 'mod+f',
  'notes.reading-mode.toggle': 'mod+e',
  'notes.back': 'mod+alt+arrowleft',
  'notes.forward': 'mod+alt+arrowright',
  'notes.link.insert': 'mod+alt+k',
  'notes.template.insert': 'mod+alt+t',
  'notes.rename': 'f2',
  'notes.split.right': 'mod+alt+\\',
  'notes.backlinks.toggle': 'mod+shift+b',
  'notes.outline.toggle': 'mod+shift+o',
}

export const HOTKEY_PRESETS: readonly HotkeyPreset[] = [
  {
    id: 'default',
    nameKey: 'hotkeys.preset.default',
    descriptionKey: 'hotkeys.preset.default.description',
    build: () => ({}),
  },
  {
    id: 'obsidian',
    nameKey: 'hotkeys.preset.obsidian',
    descriptionKey: 'hotkeys.preset.obsidian.description',
    build: (defs) => {
      const known = new Set(defs.map((d) => d.id))
      const out: KeymapOverrides = {}
      for (const [id, key] of Object.entries(OBSIDIAN)) if (known.has(id)) out[id] = key
      // Defaults that the preset does not use would clash with its keys; clear those.
      const taken = new Set(Object.values(OBSIDIAN))
      for (const d of defs) if (!(d.id in out) && d.hotkey && taken.has(d.hotkey)) out[d.id] = null
      return pruneOverrides(defs, out)
    },
  },
  {
    id: 'minimal',
    nameKey: 'hotkeys.preset.minimal',
    descriptionKey: 'hotkeys.preset.minimal.description',
    build: (defs) => {
      const out: KeymapOverrides = {}
      for (const d of defs) if (d.hotkey) out[d.id] = null
      // Keep only the switcher so there is always a way in.
      delete out['notes.quick-switcher.open']
      return pruneOverrides(defs, out)
    },
  },
]

/** Find a preset by id. */
export function getPreset(id: string): HotkeyPreset | undefined {
  return HOTKEY_PRESETS.find((p) => p.id === id)
}

/** The preset whose overrides exactly equal `overrides`, or null for a custom map. */
export function matchingPreset(
  defs: readonly CommandDefinition[],
  overrides: KeymapOverrides,
): PresetId | null {
  const mine = pruneOverrides(defs, overrides)
  const norm = (o: KeymapOverrides) =>
    JSON.stringify(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
  for (const p of HOTKEY_PRESETS) if (norm(p.build(defs)) === norm(mine)) return p.id
  return null
}

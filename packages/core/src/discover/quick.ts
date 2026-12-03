/**
 * Learning HUB — reader quick access panel (DPT-004).
 *
 * Five controls, the ones a reader changes while reading. Ids are registry
 * ids, not invented keys: a setting the registry does not declare is skipped
 * rather than drawn as a dead row.
 *
 * Owner: SET-003 (`../settings/registry`) declares the settings and their
 * defaults; this module only chooses which five the panel shows.
 */
import type { SettingDef, SettingValue } from '../settings/registry'

export const QUICK_ACCESS_LIMIT = 5

/**
 * The panel's default five: text size, contrast, motion, read aloud and the
 * numeral form, which is the reading control most often needed in Arabic.
 */
export const QUICK_ACCESS_DEFAULT_IDS: readonly string[] = [
  'appearance.font-scale',
  'appearance.increased-contrast',
  'appearance.reduced-motion',
  'audio.autoplay-cards',
  'language.numerals',
]

export interface QuickToggle {
  id: string
  labelKey: string
  value: SettingValue
  /** Catalog key for the state word, so a row never reads as a bare switch. */
  stateKey: string
}

/** The word a row shows for its current value (rule 4: state in text). */
export function stateKeyFor(def: SettingDef, value: SettingValue): string {
  if (def.type === 'boolean') return value ? 'a11y.state.on' : 'a11y.state.off'
  if (def.type === 'enum') return 'a11y.state.choice'
  return 'a11y.state.value'
}

/**
 * Builds the panel. `customIds` is the reader's own order (rule 3), capped at
 * five; an id the registry does not declare is skipped.
 */
export function buildQuickAccess(
  registry: Map<string, SettingDef>,
  values: Record<string, SettingValue>,
  customIds: readonly string[] = QUICK_ACCESS_DEFAULT_IDS,
): QuickToggle[] {
  const out: QuickToggle[] = []
  for (const id of customIds) {
    if (out.length >= QUICK_ACCESS_LIMIT) break
    const def = registry.get(id)
    if (!def) continue
    const value = values[id] ?? def.default
    out.push({ id, labelKey: def.labelKey, value, stateKey: stateKeyFor(def, value) })
  }
  return out
}

/** Keyboard order for the panel: top to bottom, then wrap (rule 2). */
export function nextQuickIndex(current: number, count: number, step: 1 | -1): number {
  if (count <= 0) return -1
  const next = (current + step + count) % count
  return next
}

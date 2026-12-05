/**
 * Resetting a settings section (SET-005).
 *
 * The plan is computed, not guessed: a section's reset lists exactly the
 * settings whose stored value differs from the registry default, with the
 * value it has now and the value it goes back to. A section where nothing
 * differs has an empty plan, which is how the UI knows to offer no button at
 * all instead of a control that does nothing.
 */
import type { SettingDef, SettingValue, SettingsSection } from './registry'

export interface ResetEntry {
  id: string
  /** Catalog key of the row's label, so the confirm can name what changes. */
  labelKey: string
  from: SettingValue
  to: SettingValue
}

export interface ResetPlan {
  section: SettingsSection
  entries: ResetEntry[]
  count: number
}

/** Value equality that understands the array-valued settings. */
export function sameValue(a: SettingValue, b: SettingValue): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => v === b[i])
  }
  return a === b
}

/**
 * What a section reset would change. `current` reads the stored value for a
 * definition; the caller owns storage, so this stays pure and testable.
 */
export function sectionResetPlan(
  registry: Map<string, SettingDef>,
  section: SettingsSection,
  current: (def: SettingDef) => SettingValue,
): ResetPlan {
  const entries: ResetEntry[] = []
  for (const def of registry.values()) {
    if (def.section !== section) continue
    const value = current(def)
    if (sameValue(value, def.default)) continue
    entries.push({ id: def.id, labelKey: def.labelKey, from: value, to: def.default })
  }
  entries.sort((a, b) => a.id.localeCompare(b.id))
  return { section, entries, count: entries.length }
}

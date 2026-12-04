/**
 * Learning HUB — Simple mode (OBS-008).
 *
 * Simple mode is one stored switch that hides the advanced parts of the app
 * without taking them away: the advanced section and the settings declared
 * advanced stop appearing, and search still finds them, marked as hidden, so
 * a person who turns simple mode on is not locked out of what they had before.
 *
 * It reads the typed settings registry (`settings/registry.ts`) rather than a
 * second list of ids, so a setting added later is classified by where it
 * lives, not by someone remembering to add it here. The switch itself is
 * declared as a `SettingDef` in this file and is registered with the rest;
 * it is device scope, because "simple on my phone" should not simplify the
 * desktop.
 */
import type { SettingDef, SettingValue } from '../settings/registry'
import {
  searchSettings,
  type SettingsSearchEntry,
  type SettingsSearchResult,
} from '../i18n/settings-search'

export const SIMPLE_MODE_SETTING_ID = 'simple-mode'

/** Sections that disappear while simple mode is on. */
export const SIMPLE_HIDDEN_SECTIONS: readonly string[] = ['advanced']

/** The switch. Registered with the rest of the settings; off by default. */
export const SIMPLE_MODE_SETTING: SettingDef = {
  id: SIMPLE_MODE_SETTING_ID,
  section: 'appearance',
  labelKey: 'cognitive.simple.settingLabel',
  descriptionKey: 'cognitive.simple.settingDescription',
  type: 'boolean',
  default: false,
  scope: 'device',
  apply: 'live',
  keywords: {
    en: ['simple', 'easy', 'advanced', 'fewer options'],
    ar: ['بسيط', 'سهل', 'متقدم', 'خيارات أقل'],
  },
}

/** Reads the stored switch. Anything but a stored true is off. */
export function isSimpleMode(stored: SettingValue | unknown): boolean {
  return stored === true
}

/**
 * A registry row that may declare itself advanced. `advanced` is the metadata flag SET-3 reads: a
 * row in an ordinary section can opt into simple-mode hiding by setting it, without moving
 * section. Until the registry's own `SettingDef` carries the field (it is S6-A's file), the flag is
 * read through this widened type, so the day it lands nothing here changes.
 */
export type AdvancedAwareDef = SettingDef & { advanced?: boolean }

/**
 * True when a setting is declared advanced: it lives in a section simple mode hides, or its own
 * `advanced` flag is set. Never a list of ids, so a setting added later is classified by what it
 * declares about itself.
 */
export function isHiddenInSimpleMode(def: AdvancedAwareDef): boolean {
  return def.advanced === true || SIMPLE_HIDDEN_SECTIONS.includes(def.section)
}

/** True when a whole section disappears while simple mode is on. */
export function isSectionHiddenInSimpleMode(section: string): boolean {
  return SIMPLE_HIDDEN_SECTIONS.includes(section)
}

/** The settings a screen shows in the current mode, in registry order. */
export function visibleSettings(
  defs: readonly SettingDef[],
  options: { simple: boolean },
): SettingDef[] {
  return options.simple ? defs.filter((def) => !isHiddenInSimpleMode(def)) : [...defs]
}

/** The settings simple mode is hiding, so the screen can say how many. */
export function hiddenSettings(defs: readonly SettingDef[]): SettingDef[] {
  return defs.filter(isHiddenInSimpleMode)
}

export interface SimpleSearchHit extends SettingsSearchResult {
  /** True when the hit is a setting simple mode is hiding. */
  hidden: boolean
}

/**
 * Search over the full index (rule 3: search still finds the hidden ones).
 * The caller renders a hidden hit with its way back in; nothing is dropped.
 */
export function searchInSimpleMode(
  index: readonly SettingsSearchEntry[],
  query: string,
  defs: readonly SettingDef[],
  options: { simple: boolean },
): SimpleSearchHit[] {
  const byId = new Map(defs.map((def) => [def.id, def]))
  return searchSettings(index, query).map((hit) => {
    const def = byId.get(hit.id)
    return { ...hit, hidden: options.simple && def ? isHiddenInSimpleMode(def) : false }
  })
}

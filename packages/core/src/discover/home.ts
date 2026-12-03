/**
 * Learning HUB — accessibility settings home (DPT-001).
 *
 * Groups the accessibility settings the typed registry already declares
 * (`SETTINGS_REGISTRY` in `../settings/registry`) into the five groups
 * DPT-001 names, and owns the group reset. This module declares no settings
 * and translates no labels: labels stay catalog keys so the existing i18n
 * pipeline renders them.
 *
 * Owners this leans on, rather than forks: SET-003 (`../settings/registry`)
 * owns every setting declaration and the per-setting reset, SET-002
 * (`../i18n/settings-search`) owns matching a query to a setting.
 */
import { resetValue, type SettingDef, type SettingValue } from '../settings/registry'

/** The five groups DPT-001 rule 1 names, in the order the page shows them. */
export const A11Y_GROUPS = ['vision', 'motion', 'hearing', 'input', 'reading'] as const
export type A11yGroup = (typeof A11Y_GROUPS)[number]

/** Route of the home page, so the first-run flow links one constant (rule 4). */
export const A11Y_HOME_PATH = '/settings/accessibility'

/**
 * Which accessibility group each setting belongs to. Only settings the
 * registry declares appear on the page, so an id listed here that the
 * registry later renames shows up in {@link unknownHomeSettings} instead of
 * silently disappearing.
 */
export const A11Y_GROUP_BY_SETTING: Readonly<Record<string, A11yGroup>> = {
  'appearance.font-scale': 'vision',
  'appearance.increased-contrast': 'vision',
  'appearance.reduced-transparency': 'vision',
  'appearance.reduced-motion': 'motion',
  'vlm.speech-volume': 'hearing',
  'vlm.ui-sounds-volume': 'hearing',
  'audio.autoplay-cards': 'hearing',
  'focus.cue.volume': 'hearing',
  'shortcuts.enabled': 'input',
  'shortcuts.keep-chords': 'input',
  'appearance.editor-width': 'reading',
  'language.numerals': 'reading',
  'language.direction-override': 'reading',
  'audio.playback-speed': 'reading',
}

export interface A11yGroupSection {
  group: A11yGroup
  /** Catalog key for the group heading. */
  titleKey: string
  settings: SettingDef[]
}

export function groupForSetting(settingId: string): A11yGroup | undefined {
  return A11Y_GROUP_BY_SETTING[settingId]
}

/**
 * Builds the home sections. Every group is present even when it is empty, so
 * the page always shows five headings and a reader can tell "nothing here"
 * from "did not load".
 */
export function buildA11yHome(registry: Map<string, SettingDef>): A11yGroupSection[] {
  const all = [...registry.values()]
  return A11Y_GROUPS.map((group) => ({
    group,
    titleKey: `a11y.group.${group}`,
    settings: all.filter((def) => A11Y_GROUP_BY_SETTING[def.id] === group),
  }))
}

/** The defaults a group reset writes, keyed by setting id (rule 3). */
export function resetGroup(
  registry: Map<string, SettingDef>,
  group: A11yGroup,
): Record<string, SettingValue> {
  const out: Record<string, SettingValue> = {}
  for (const def of registry.values()) {
    if (A11Y_GROUP_BY_SETTING[def.id] !== group) continue
    out[def.id] = resetValue(def)
  }
  return out
}

/** Grouped ids the registry does not declare — drift between map and registry. */
export function unknownHomeSettings(registry: Map<string, SettingDef>): string[] {
  return Object.keys(A11Y_GROUP_BY_SETTING).filter((id) => !registry.has(id))
}

/**
 * Settings the registry declares that no group claims. Reported rather than
 * hidden: an accessibility setting with no home is a discoverability bug.
 */
export function ungroupedSettings(registry: Map<string, SettingDef>): string[] {
  return [...registry.values()]
    .map((def) => def.id)
    .filter((id) => A11Y_GROUP_BY_SETTING[id] === undefined)
}

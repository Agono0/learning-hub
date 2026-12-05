/**
 * Learning HUB — settings discoverability checks (DPT-008).
 *
 * Registry-based checks that fail with a named code when a setting cannot be
 * found by search, cannot be reached by keyboard, or reads ambiguously. They
 * run over a fixture, so the same functions check the real registry in a test
 * and a deliberately broken fixture in another.
 *
 * Owner: matching is SET-002 (`../i18n/settings-search`), declarations are
 * SET-003 (`../settings/registry`). This module adds the checks, not another
 * search.
 */
import { searchSettings, type SettingsSearchEntry } from '../i18n/settings-search'
import { buildSettingsSearchIndex } from '../i18n/settings-search'
import type { SettingDef } from '../settings/registry'

/** Rule 2: every setting carries at least two synonyms per language. */
export const MIN_SYNONYMS = 2
/** Rule 5: every setting is reachable within this many Tab presses. */
export const MAX_TABS = 40
/** Rule 3: a label query returns its own setting inside the first N results. */
export const LABEL_TOP_N = 3

export interface DiscoveryFixture {
  settings: readonly SettingDef[]
  index: readonly SettingsSearchEntry[]
  /** Rendered label per setting id, per locale. */
  labels: Readonly<Record<string, Readonly<Record<string, string>>>>
  /** State word rendered beside each setting, per setting id. */
  states?: Readonly<Record<string, string>>
  /** The Tab order the settings page produces, as setting ids. */
  tabOrder: readonly string[]
  /**
   * What the Tab budget counts from. `page` (the default) counts from the top of the page;
   * `section` counts from the section's own heading, which the jump index and the settings
   * search both link to, so a reader starts there rather than at the top.
   */
  tabBudgetFrom?: 'page' | 'section'
}

export interface DiscoveryFinding {
  /** Stable code, ending in the setting id when it is about one setting. */
  code: string
  settingId: string
}

const LOCALES = ['en', 'ar'] as const

/** Rule 2. A setting with fewer than two synonyms in a locale fails. */
export function checkSynonyms(settings: readonly SettingDef[]): DiscoveryFinding[] {
  const findings: DiscoveryFinding[] = []
  for (const def of settings) {
    for (const locale of LOCALES) {
      const words = def.keywords?.[locale] ?? []
      if (words.length < MIN_SYNONYMS) {
        findings.push({ code: `missing_synonyms:${def.id}`, settingId: def.id })
      }
    }
  }
  return findings
}

/** Rule 3: searching a setting's own label returns it in the top three. */
export function checkLabelSearch(fixture: DiscoveryFixture, locale = 'en'): DiscoveryFinding[] {
  const findings: DiscoveryFinding[] = []
  for (const def of fixture.settings) {
    const label = fixture.labels[def.id]?.[locale] ?? ''
    if (!label) {
      findings.push({ code: `missing_label:${def.id}`, settingId: def.id })
      continue
    }
    const hits = searchSettings(fixture.index, label)
      .slice(0, LABEL_TOP_N)
      .map((r) => r.id)
    if (!hits.includes(def.id)) {
      findings.push({ code: `label_not_top${LABEL_TOP_N}:${def.id}`, settingId: def.id })
    }
  }
  return findings
}

/** Rule 4: each Arabic synonym finds its own setting after folding. */
export function checkArabicSynonyms(fixture: DiscoveryFixture): DiscoveryFinding[] {
  const findings: DiscoveryFinding[] = []
  for (const def of fixture.settings) {
    for (const word of def.keywords?.ar ?? []) {
      const hits = searchSettings(fixture.index, word).map((r) => r.id)
      if (!hits.includes(def.id)) {
        findings.push({ code: `arabic_synonym_miss:${def.id}`, settingId: def.id })
      }
    }
  }
  return findings
}

/** Rule 5: Tab order reaches every setting within the budget. */
export function checkTabReach(fixture: DiscoveryFixture, budget = MAX_TABS): DiscoveryFinding[] {
  const findings: DiscoveryFinding[] = []
  const bySection = fixture.tabBudgetFrom === 'section'
  const sectionOf = new Map(fixture.settings.map((def) => [def.id, def.section]))
  fixture.settings.forEach((def) => {
    const order = bySection
      ? fixture.tabOrder.filter((id) => sectionOf.get(id) === def.section)
      : fixture.tabOrder
    const position = order.indexOf(def.id)
    if (position === -1 || position + 1 > budget) {
      findings.push({ code: `tab_unreachable:${def.id}`, settingId: def.id })
    }
  })
  return findings
}

/** Rule 6: the accessible name is the label plus the state word, in that order. */
export function accessibleName(
  fixture: DiscoveryFixture,
  settingId: string,
  locale = 'en',
): string {
  const label = fixture.labels[settingId]?.[locale] ?? ''
  const state = fixture.states?.[settingId] ?? ''
  return state ? `${label} ${state}`.trim() : label.trim()
}

export function checkAccessibleNames(fixture: DiscoveryFixture): DiscoveryFinding[] {
  const findings: DiscoveryFinding[] = []
  for (const def of fixture.settings) {
    const name = accessibleName(fixture, def.id)
    const label = (fixture.labels[def.id]?.['en'] ?? '').trim()
    if (!label) {
      findings.push({ code: `missing_label:${def.id}`, settingId: def.id })
      continue
    }
    if (!name.startsWith(label)) {
      findings.push({ code: `bad_accessible_name:${def.id}`, settingId: def.id })
    }
  }
  return findings
}

/** Rule 7: two settings on one page never share a label. */
export function checkDuplicateLabels(fixture: DiscoveryFixture, locale = 'en'): DiscoveryFinding[] {
  const findings: DiscoveryFinding[] = []
  const bySection = new Map<string, Map<string, string>>()
  for (const def of fixture.settings) {
    const label = (fixture.labels[def.id]?.[locale] ?? '').trim()
    if (!label) continue
    const seen = bySection.get(def.section) ?? new Map<string, string>()
    const first = seen.get(label)
    if (first !== undefined) {
      findings.push({ code: `duplicate_label:${def.id}`, settingId: def.id })
      continue
    }
    seen.set(label, def.id)
    bySection.set(def.section, seen)
  }
  return findings
}

/** Every check, in a stable order so a failure list reads the same twice. */
export function runDiscoveryChecks(fixture: DiscoveryFixture): DiscoveryFinding[] {
  return [
    ...checkSynonyms(fixture.settings),
    ...checkLabelSearch(fixture),
    ...checkArabicSynonyms(fixture),
    ...checkTabReach(fixture),
    ...checkAccessibleNames(fixture),
    ...checkDuplicateLabels(fixture),
  ]
}

/**
 * The fixture for the real registry: labels come from the catalogs, the Tab order is the order
 * the settings page lists rows in (registry order), and the budget counts from the section
 * heading. The same checks that fail a broken fixture then run over what ships.
 */
export function buildRegistryFixture(
  registry: ReadonlyMap<string, SettingDef>,
  catalogs: Readonly<Record<'en' | 'ar', Readonly<Record<string, string>>>>,
): DiscoveryFixture {
  const settings = [...registry.values()]
  const labels: Record<string, Record<string, string>> = {}
  for (const def of settings) {
    labels[def.id] = { en: catalogs.en[def.labelKey] ?? '', ar: catalogs.ar[def.labelKey] ?? '' }
  }
  return {
    settings,
    index: buildSettingsSearchIndex(settings, catalogs),
    labels,
    tabOrder: settings.map((def) => def.id),
    tabBudgetFrom: 'section',
  }
}

/**
 * Learning HUB — Settings search index (SET-002 core).
 *
 * The index is built from the registry declarations, never from rendered
 * DOM (SET-002 rule 1), so hidden or lazy sections still match. Matching
 * covers label, description and declared keywords in every shipped locale,
 * through the shared normalizer (rule 2/3): an Arabic query without
 * diacritics matches a label that has them. Search runs fully locally.
 */
import { normalizeForSearch } from './normalize'
import { CATALOGS, SUPPORTED_LOCALES, type SupportedLocale } from './index'
import type { SettingDef } from '../settings/registry'

/** One searchable settings row. */
export interface SettingsSearchEntry {
  id: string
  section: string
  /** Normalized haystack: label + description + keywords, all locales. */
  haystack: string
}

export interface SettingsSearchResult {
  id: string
  section: string
}

/** Fills `{name}` placeholders from the setting's params, so the index holds the text a row shows. */
function fillParams(text: string, params: SettingDef['descriptionParams']): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (m, name: string) =>
    name in params ? String(params[name]) : m,
  )
}

/**
 * Builds the search entries for a registry. Translation happens at index
 * time; queries then match any locale regardless of the active one.
 */
export function buildSettingsSearchIndex(
  defs: Iterable<SettingDef>,
  catalogs: Record<string, Record<string, string>> = CATALOGS,
): SettingsSearchEntry[] {
  const entries: SettingsSearchEntry[] = []
  for (const def of defs) {
    const parts: string[] = []
    for (const locale of SUPPORTED_LOCALES) {
      const catalog = catalogs[locale as SupportedLocale]
      if (!catalog) continue
      const label = catalog[def.labelKey]
      const rawDescription = catalog[def.descriptionKey]
      const description = rawDescription && fillParams(rawDescription, def.descriptionParams)
      if (label) parts.push(label)
      if (description) parts.push(description)
      for (const kw of def.keywords?.[locale as SupportedLocale] ?? []) parts.push(kw)
    }
    entries.push({
      id: def.id,
      section: def.section,
      haystack: normalizeForSearch(parts.join(' ')),
    })
  }
  return entries
}

/**
 * Runs a query. Normalized substring match over every locale's text;
 * returns registry order. An empty query returns everything (the caller
 * renders the section list, not a result list, in that case).
 */
export function searchSettings(
  index: readonly SettingsSearchEntry[],
  query: string,
): SettingsSearchResult[] {
  const q = normalizeForSearch(query)
  if (!q) return index.map(({ id, section }) => ({ id, section }))
  return index.filter((e) => e.haystack.includes(q)).map(({ id, section }) => ({ id, section }))
}

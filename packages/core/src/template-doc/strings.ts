/**
 * Strings per language (VTB-132). A text value is a literal or a key into the
 * document's string table. Selection order: the learner's chosen template
 * language, the app language, the template default. A missing translation
 * falls back to the default; the builder shows missing counts before publish.
 */
import type { TemplateDocument } from './schema'

export interface LanguagePrefs {
  /** The learner's per-template choice, if any. */
  templateLanguage?: string
  appLanguage?: string
}

export const STRING_KEY_PREFIX = 'str:'

export function isStringKey(value: string): boolean {
  return value.startsWith(STRING_KEY_PREFIX)
}

function norm(tag: string): string {
  return tag.toLowerCase()
}

/** Pick the language to use: first of the preferred list the template ships. */
export function pickLanguage(doc: TemplateDocument, prefs: LanguagePrefs): string {
  const shipped = new Set([doc.meta.language, ...doc.meta.languages].map(norm))
  const tryTag = (tag?: string): string | undefined => {
    if (!tag) return undefined
    const t = norm(tag)
    if (shipped.has(t)) return t
    const primary = t.split('-')[0]
    return shipped.has(primary) ? primary : undefined
  }
  return tryTag(prefs.templateLanguage) ?? tryTag(prefs.appLanguage) ?? norm(doc.meta.language)
}

/**
 * Resolve a text value. A non-key is returned as is. A key looks up the picked
 * language, then the default language, then returns the key so a gap is
 * visible rather than blank.
 */
export function resolveString(doc: TemplateDocument, value: string, prefs: LanguagePrefs): string {
  if (!isStringKey(value)) return value
  const key = value.slice(STRING_KEY_PREFIX.length)
  const table = doc.strings[key]
  if (!table) return value
  const byLang = new Map(Object.entries(table).map(([k, v]) => [norm(k), v]))
  const lang = pickLanguage(doc, prefs)
  return byLang.get(lang) ?? byLang.get(norm(doc.meta.language)) ?? value
}

export interface MissingStrings {
  /** Count of keys with no value, per non-default language. */
  perLanguage: Record<string, number>
  /** Keys missing for each language, sorted. */
  keys: Record<string, string[]>
  /** Languages with at least one missing key (release details, VTB-421). */
  incomplete: string[]
}

export function missingStrings(doc: TemplateDocument): MissingStrings {
  const def = norm(doc.meta.language)
  const langs = [...new Set(doc.meta.languages.map(norm))].filter((l) => l !== def)
  const perLanguage: Record<string, number> = {}
  const keys: Record<string, string[]> = {}
  for (const l of langs) {
    const missing: string[] = []
    for (const [k, table] of Object.entries(doc.strings)) {
      const have = new Set(Object.keys(table).map(norm))
      if (!have.has(l)) missing.push(k)
    }
    missing.sort()
    perLanguage[l] = missing.length
    keys[l] = missing
  }
  return { perLanguage, keys, incomplete: langs.filter((l) => perLanguage[l] > 0) }
}

/** A string key whose default-language value is missing is an error (nothing to fall back to). */
export function keysWithoutDefault(doc: TemplateDocument): string[] {
  const def = norm(doc.meta.language)
  return Object.entries(doc.strings)
    .filter(([, t]) => !Object.keys(t).some((l) => norm(l) === def))
    .map(([k]) => k)
    .sort()
}

/** Page direction follows the language when it is right to left. */
export function languageDirection(tag: string): 'ltr' | 'rtl' {
  const primary = tag.split('-')[0].toLowerCase()
  return ['ar', 'fa', 'he', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv'].includes(primary) ? 'rtl' : 'ltr'
}

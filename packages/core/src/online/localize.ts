/**
 * Item text in more than one language (MKT-403).
 *
 * AS BUILT: the search text and filters stay in marketplace/catalog.ts and the publish payload in
 * marketplace/publish-preview.ts. This module adds the localised field: the map it stores, the
 * display fallback order, the per field limits, and matching across every variant.
 */

export const ITEM_LANGUAGES = ['ar', 'en'] as const
export type ItemLanguage = (typeof ITEM_LANGUAGES)[number]

export type LocalizedText = Partial<Record<ItemLanguage, string>>

export const NAME_MAX = 200
export const DESCRIPTION_MAX = 2_000

export type LocalizedField = 'name' | 'description' | 'tags'

export const FIELD_LIMIT: Readonly<Record<'name' | 'description', number>> = {
  name: NAME_MAX,
  description: DESCRIPTION_MAX,
}

export interface DisplayText {
  text: string
  language: ItemLanguage | null
  /** True when the reader's language was missing and another one was shown. */
  fallback: boolean
  /** No machine translation is offered in v1, so this is always false. */
  machine: false
}

/**
 * Rule 2: the reader's language, then the item's declared default, then any available language.
 */
export function displayText(
  field: LocalizedText,
  readerLanguage: ItemLanguage,
  defaultLanguage: ItemLanguage,
): DisplayText {
  const direct = field[readerLanguage]
  if (direct !== undefined)
    return { text: direct, language: readerLanguage, fallback: false, machine: false }
  const preferred = field[defaultLanguage]
  if (preferred !== undefined) {
    return { text: preferred, language: defaultLanguage, fallback: true, machine: false }
  }
  for (const language of ITEM_LANGUAGES) {
    const value = field[language]
    if (value !== undefined) return { text: value, language, fallback: true, machine: false }
  }
  return { text: '', language: null, fallback: false, machine: false }
}

export type FieldProblem = 'missing' | 'too_long'

export interface FieldIssue {
  field: LocalizedField
  problem: FieldProblem
  limit: number | null
}

/** Rule 1 and rule 5: at least one language is required, and each field has its own limit. */
export function publishTextCheck(input: {
  name: LocalizedText
  description: LocalizedText
  tags?: readonly LocalizedText[]
}): FieldIssue[] {
  const issues: FieldIssue[] = []
  const check = (field: 'name' | 'description', value: LocalizedText): void => {
    const limit = FIELD_LIMIT[field]
    const filled = ITEM_LANGUAGES.map((language) => value[language]).filter(
      (text): text is string => typeof text === 'string' && text.trim().length > 0,
    )
    if (filled.length === 0) {
      issues.push({ field, problem: 'missing', limit })
      return
    }
    if (filled.some((text) => text.length > limit)) {
      issues.push({ field, problem: 'too_long', limit })
    }
  }
  check('name', input.name)
  check('description', input.description)
  for (const tag of input.tags ?? []) {
    const filled = ITEM_LANGUAGES.some((language) => (tag[language] ?? '').trim().length > 0)
    if (!filled) issues.push({ field: 'tags', problem: 'missing', limit: null })
  }
  return issues
}

/** Rule 3: search indexes every variant, so an Arabic query finds an item with an English name. */
export function searchVariants(field: LocalizedText): string[] {
  return ITEM_LANGUAGES.map((language) => field[language] ?? '').filter((text) => text.length > 0)
}

export function matchesLocalized(field: LocalizedText, query: string): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return true
  const haystack = searchVariants(field).join('\n').toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

/** Rule 6: editing one language never touches another. */
export function setLanguage(
  field: LocalizedText,
  language: ItemLanguage,
  text: string,
): LocalizedText {
  return { ...field, [language]: text }
}

export function removeLanguage(field: LocalizedText, language: ItemLanguage): LocalizedText {
  const next = { ...field }
  delete next[language]
  return next
}

export interface Completeness {
  /** Share of the fields that carry the reader's language, for the publish form indicator. */
  filled: ItemLanguage[]
  missing: ItemLanguage[]
}

export function completeness(fields: readonly LocalizedText[]): Completeness {
  const filled: ItemLanguage[] = []
  const missing: ItemLanguage[] = []
  for (const language of ITEM_LANGUAGES) {
    const has = fields.every((field) => (field[language] ?? '').trim().length > 0)
    if (has) filled.push(language)
    else missing.push(language)
  }
  return { filled, missing }
}

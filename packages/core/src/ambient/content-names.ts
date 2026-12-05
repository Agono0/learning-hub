/**
 * Written names for bundled ambient content (AMB-956).
 *
 * Bundled scenes ship with an English name in the scene document itself, so a
 * shared or exported scene always carries something readable. This module adds
 * the reviewed Arabic name beside it, keeps the stable id as the only key that
 * scenes and presets refer to (rule 6: a rename never breaks a binding), and
 * reports what a release would ship without a translation (rule 3: fall back
 * to English and flag it, never ship it silently).
 */
export const CONTENT_NAME_MAX = 90

export interface ContentName {
  /** Stable id, the scene or preset id. Never derived from a name. */
  id: string
  /** The English name, identical to the name in the scene document. */
  en: string
  /** The reviewed Arabic name, or null when the translation is missing. */
  ar: string | null
}

/** Names for the content that ships in the bundle. Grows as content lands. */
export const BUILTIN_CONTENT_NAMES: readonly ContentName[] = [
  { id: 'builtin-scene-rainy-cafe', en: 'Rainy cafe', ar: 'مقهى تحت المطر' },
  { id: 'builtin-scene-night-study', en: 'Night study', ar: 'دراسة ليلية' },
]

const BY_ID = new Map(BUILTIN_CONTENT_NAMES.map((entry) => [entry.id, entry]))

/**
 * The name to show for a bundled item. Arabic is used only when the locale asks
 * for it and a reviewed translation exists; anything else falls back to English
 * so a missing translation is never a blank label.
 */
export function contentName(id: string, locale: string): { name: string; translated: boolean } {
  const entry = BY_ID.get(id)
  if (!entry) return { name: '', translated: false }
  const wantsArabic = locale.toLowerCase().startsWith('ar')
  if (wantsArabic && entry.ar) return { name: entry.ar, translated: true }
  return { name: entry.en, translated: false }
}

export interface ContentNameReport {
  /** Ids with no Arabic name, in bundle order. */
  missingArabic: string[]
  /** Ids whose English or Arabic name is longer than CONTENT_NAME_MAX. */
  tooLong: string[]
  /** Ids listed twice, which would make a lookup order-dependent. */
  duplicates: string[]
}

/**
 * What a release would ship incomplete. Called by the build report so the count
 * is a number in CI rather than a reviewer's impression (rule 7).
 */
export function contentNameReport(
  items: readonly ContentName[] = BUILTIN_CONTENT_NAMES,
): ContentNameReport {
  const seen = new Set<string>()
  const duplicates: string[] = []
  const missingArabic: string[] = []
  const tooLong: string[] = []
  for (const item of items) {
    if (seen.has(item.id)) duplicates.push(item.id)
    seen.add(item.id)
    if (!item.ar || !item.ar.trim()) missingArabic.push(item.id)
    if (item.en.length > CONTENT_NAME_MAX) tooLong.push(item.id)
    else if (item.ar && item.ar.length > CONTENT_NAME_MAX) tooLong.push(item.id)
  }
  return { missingArabic, tooLong, duplicates: [...new Set(duplicates)] }
}

/**
 * The locale manifest: the one list of interface languages the app ships.
 *
 * Everything that has to know "which languages exist" reads this list and nothing else: the
 * settings enum, the language picker, text direction, the device-language match, the catalog
 * loaders' placeholders, the pre-paint script in `apps/web/src/lib/locale-init.ts` (generated from
 * it, not written beside it) and the coverage check (`scripts/i18n-coverage.mjs`).
 *
 * Adding a language is `npm run new-locale -- <code> <English name> <native name> <ltr|rtl>`
 * (docs/adding-a-language.md). The script writes an empty catalog and inserts one line at each
 * `new-locale:` anchor in the files that list catalogs by name. Codes are base-language subtags
 * (`fr`, not `fr-CA`): the negotiation in `locale-negotiation.ts` maps `fr-CA` to `fr`.
 */
import { resolveLocale } from './locale-negotiation'

export interface LocaleEntry {
  /** Base-language subtag, lowercase, 2 or 3 letters. */
  code: string
  englishName: string
  /** The language's own name, shown in the picker for a language with no translated label. */
  nativeName: string
  dir: 'ltr' | 'rtl'
  /**
   * `complete`: every English key must have a value here, and the coverage check fails when one is
   * missing. `partial`: a missing key falls back to English on screen and is reported as coverage,
   * never hidden. A scaffolded locale starts `partial`.
   */
  coverage: 'complete' | 'partial'
}

export const LOCALES = [
  { code: 'en', englishName: 'English', nativeName: 'English', dir: 'ltr', coverage: 'complete' },
  { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', dir: 'rtl', coverage: 'complete' },
  // new-locale:insert
] as const satisfies readonly LocaleEntry[]

export type LocaleCode = (typeof LOCALES)[number]['code']

export const LOCALE_CODES: readonly LocaleCode[] = LOCALES.map((l) => l.code)

/** The locale every missing word falls back to. */
export const DEFAULT_LOCALE: LocaleCode = 'en'

/** The manifest entry for a tag, matched on its base language: "ar-EG" finds "ar". */
export function findLocale(tag: string): LocaleEntry | undefined {
  const base = tag.split('-')[0]!.toLowerCase()
  return LOCALES.find((l) => l.code === base)
}

/** Text direction for a tag. A language the app does not ship reads left to right, as before. */
export function localeDirection(tag: string): 'ltr' | 'rtl' {
  return findLocale(tag)?.dir ?? 'ltr'
}

/**
 * The shipped locale a device's language list asks for. The list is in the device's own priority
 * order; each tag is matched down its own fallback chain before the next one is tried, so a
 * shipped language later in the list beats an unshipped one earlier. Nothing shipped matches:
 * English.
 */
export function deviceLocale(
  languages: readonly string[],
  codes: readonly string[] = LOCALE_CODES,
): string {
  for (const tag of languages) {
    const hit = resolveLocale(tag, codes, DEFAULT_LOCALE)
    if (!hit.fellBack) return hit.valid
  }
  return DEFAULT_LOCALE
}

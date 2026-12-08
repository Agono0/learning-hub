/**
 * Words for the page alias screen (KNW-282), owned by the `pages-aliases` lane.
 *
 * They used to be a local `{ en, ar }` map here, which no lane could lint and which the translations
 * page could only list as unchecked copy. The strings now live in
 * `@learning-hub/core/i18n/catalogs/lanes/pages-aliases` (English) and its `.ar` sibling; this module
 * is the view the screen reads, and it keeps the short key names, including the `refused.<code>`
 * ones the core module's own refusal names produce.
 */
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/pages-aliases'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/pages-aliases.ar'

export type AliasLocale = 'en' | 'ar'

const PREFIX = 'aliases.'

/** The lane's keys with the lane prefix off, which is the shape the screen reads. */
function short(map: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(map).map(([key, value]) => [
      key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key,
      value,
    ]),
  )
}

export const ALIAS_STRINGS: Record<AliasLocale, Record<string, string>> = {
  en: short(laneEn),
  ar: short(laneAr),
}

/** `{n}` and `{title}` style fill, without a formatter dependency. */
export function aliasFill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  )
}

/** The sentence for a refusal, with the owning page named when the rule supplies one. */
export function refusalText(
  locale: AliasLocale,
  refused: string,
  ownerTitle?: string | null,
): string {
  const s = ALIAS_STRINGS[locale]
  const known = s[`refused.${refused}`]
  if (known === undefined) return s['refused.duplicate'] ?? refused
  return aliasFill(known, { title: ownerTitle ?? '' })
}

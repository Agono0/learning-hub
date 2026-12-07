/**
 * Copy for the skill graph editor (spec 05.26 KNW-351). The words themselves live in the
 * `l30-skill-graph` lane, so `check:arabic`, `check-i18n-parity` and the plural ratchet see them;
 * this module maps the screen's key names onto the lane's and hands back the text for a locale.
 *
 * The Arabic is imported rather than loaded: the editor paints its words on the route's first
 * paint, and a lane fetched after mount would flash English first.
 */
import { layerCatalogs, type Translator } from '@learning-hub/core/i18n/index'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { en as skillGraphEn } from '@learning-hub/core/i18n/catalogs/lanes/l30-skill-graph'
import { ar as skillGraphAr } from '@learning-hub/core/i18n/catalogs/lanes/l30-skill-graph.ar'
import { createAppTranslator } from '@/lib/app-translator'

type LaneKey = keyof typeof skillGraphEn

/** A lane key without its `skillgraph.` prefix, which is how the screen names it. */
export type SkillGraphCopyKey = LaneKey extends `skillgraph.${infer K}` ? K : never

export type SkillGraphLocale = 'en' | 'ar'

/** One view per module, so the translator memo sees the same object every render. */
const CATALOGS = layerCatalogs({ en: skillGraphEn, ar: skillGraphAr })

const translators = new Map<SkillGraphLocale, Translator>()

/** The translator for a locale, built once. Digits follow the language, not the account. */
function translatorFor(locale: SkillGraphLocale): Translator {
  const cached = translators.get(locale)
  if (cached) return cached
  const built = createAppTranslator(locale, locale === 'ar' ? 'arab' : 'latn', {
    catalogs: CATALOGS,
  })
  translators.set(locale, built)
  return built
}

/** The arrow for a prerequisite link: it has to point from the needed skill to the one it unlocks. */
export function linkArrow(locale: SkillGraphLocale): string {
  return locale === 'ar' ? '\u2190' : '\u2192'
}

export function skillGraphLocale(stored: string | undefined): SkillGraphLocale {
  return stored?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

/**
 * The text for a key in a locale, with the `{name}` holes filled.
 *
 * A number in a plain hole is written in the reader's digits. A key whose copy is a plural block
 * gets the numbers raw, because the block picks the category from the number and shapes `#` itself.
 */
export function skillGraphText(
  locale: SkillGraphLocale,
  key: SkillGraphCopyKey,
  vars: Record<string, string | number> = {},
): string {
  const laneKey = `skillgraph.${key}` as LaneKey
  const source: string = locale === 'ar' ? skillGraphAr[laneKey] : skillGraphEn[laneKey]
  const args = source.includes(', plural,')
    ? vars
    : Object.fromEntries(
        Object.entries(vars).map(([name, value]) => [
          name,
          typeof value === 'number'
            ? formatNumber(value, locale, undefined, locale === 'ar' ? 'arab' : 'latn')
            : value,
        ]),
      )
  return translatorFor(locale).t(laneKey, args)
}

/** The refusal copy for a route error code, or the generic failure line for one the screen does not know. */
export function skillGraphRefusal(locale: SkillGraphLocale, code: string | undefined): string {
  const key = `skillgraph.refused.${code ?? ''}`
  if (key in skillGraphEn)
    return skillGraphText(locale, `refused.${code ?? ''}` as SkillGraphCopyKey)
  return skillGraphText(locale, 'failed')
}

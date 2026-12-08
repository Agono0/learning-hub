/**
 * Copy for the skill graph editor (spec 05.26 KNW-351), owned by the `skill-graph` lane.
 *
 * The words used to sit here as `EN`/`AR` side by side, so no lane could lint them and the
 * translations page could only list this file as unchecked copy. They now live in
 * `@learning-hub/core/i18n/catalogs/lanes/skill-graph` (English) and its `.ar` sibling; this module
 * keeps the key names, the `{n}`/`{title}` holes and the plural-block handling unchanged.
 */
import { formatMessage, hasMessageBlock } from '@learning-hub/core/i18n/plural'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/skill-graph'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/skill-graph.ar'

const PREFIX = 'skillGraph.'

/** The lane's keys with the lane prefix off, which is the shape this module reads. */
function short(map: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(map).map(([key, value]) => [
      key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key,
      value,
    ]),
  )
}

export type SkillGraphCopyKey =
  | 'title'
  | 'intro'
  | 'notDriving'
  | 'subjects'
  | 'subjectName'
  | 'addSubject'
  | 'noSubjects'
  | 'deleteSubject'
  | 'confirmDeleteSubject'
  | 'pickSubject'
  | 'skills'
  | 'skillTitle'
  | 'skillDescription'
  | 'addSkill'
  | 'saveSkill'
  | 'editSkill'
  | 'cancel'
  | 'deleteSkill'
  | 'noSkills'
  | 'needsFirst'
  | 'leadsTo'
  | 'links'
  | 'linkFrom'
  | 'linkTo'
  | 'addLink'
  | 'noLinks'
  | 'removeLink'
  | 'linkRow'
  | 'redundant'
  | 'redundantNote'
  | 'deleteAsk'
  | 'reconnect'
  | 'remove'
  | 'counts'
  | 'loading'
  | 'failed'
  | 'refused.empty-title'
  | 'refused.title-too-long'
  | 'refused.description-too-long'
  | 'refused.too-many-nodes'
  | 'refused.title-clash'
  | 'refused.empty-name'
  | 'refused.name-too-long'
  | 'refused.name-clash'
  | 'refused.too-many-subjects'
  | 'refused.self-edge'
  | 'refused.duplicate'
  | 'refused.missing-node'
  | 'refused.too-many-edges'
  | 'refused.cycle'
  | 'refused.subject-not-found'
  | 'refused.node-not-found'
  | 'refused.edge-not-found'

const EN = short(laneEn) as Record<SkillGraphCopyKey, string>
const AR = short(laneAr) as Record<SkillGraphCopyKey, string>

/** Both locales, in the shape `scripts/check-arabic-quality.mjs` reads a copy module in. */
export const SKILL_GRAPH_COPY: Record<SkillGraphLocale, Record<SkillGraphCopyKey, string>> = {
  en: EN,
  ar: AR,
}

/** The arrow for a prerequisite link: it has to point from the needed skill to the one it unlocks. */
export function linkArrow(locale: SkillGraphLocale): string {
  return locale === 'ar' ? '\u2190' : '\u2192'
}

export type SkillGraphLocale = 'en' | 'ar'

export function skillGraphLocale(stored: string | undefined): SkillGraphLocale {
  return stored?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

/** The text for a key in a locale, with `{name}` holes filled. */
export function skillGraphText(
  locale: SkillGraphLocale,
  key: SkillGraphCopyKey,
  vars: Record<string, string | number> = {},
): string {
  const text = locale === 'ar' ? AR[key] : EN[key]
  if (hasMessageBlock(text)) return formatMessage(text, vars, locale)
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''))
}

/** The refusal copy for a route error code, or the generic failure line for one the screen does not know. */
export function skillGraphRefusal(locale: SkillGraphLocale, code: string | undefined): string {
  const key = `refused.${code ?? ''}` as SkillGraphCopyKey
  return key in EN ? skillGraphText(locale, key) : skillGraphText(locale, 'failed')
}

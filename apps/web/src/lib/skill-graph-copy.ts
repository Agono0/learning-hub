/**
 * Copy for the skill graph editor (spec 05.26 KNW-351). The words live in the `l30-skill-graph`
 * lane, so `check:arabic`, `check-i18n-parity` and the plural ratchet see them.
 *
 * Every key is a literal `t('skillgraph.…')` call rather than a template, so
 * `gen-surface-manifests` can see which lane this module paints and keep the surface's manifest
 * honest. A template-built key is invisible to that generator, and the lane then never reaches the
 * surface's first paint.
 *
 * The Arabic is imported rather than loaded: the editor paints its words on the route's first
 * paint, and a lane fetched after mount would flash English first.
 */
import { layerCatalogs, type Translator } from '@learning-hub/core/i18n/index'
import { en as skillGraphEn } from '@learning-hub/core/i18n/catalogs/lanes/l30-skill-graph'
import { ar as skillGraphAr } from '@learning-hub/core/i18n/catalogs/lanes/l30-skill-graph.ar'
import { createAppTranslator } from '@/lib/app-translator'

type LaneKey = keyof typeof skillGraphEn

/** A lane key without its `skillgraph.` prefix, which is how the screen names it. */
export type SkillGraphCopyKey = LaneKey extends `skillgraph.${infer K}` ? K : never

export type SkillGraphLocale = 'en' | 'ar'

type Vars = Record<string, string | number>

/** One reader per key: the key is spelled out so the surface-lane generator can find it. */
const TEXT = {
  title: (t) => t('skillgraph.title'),
  intro: (t) => t('skillgraph.intro'),
  notDriving: (t) => t('skillgraph.notDriving'),
  subjects: (t) => t('skillgraph.subjects'),
  subjectName: (t) => t('skillgraph.subjectName'),
  addSubject: (t) => t('skillgraph.addSubject'),
  noSubjects: (t) => t('skillgraph.noSubjects'),
  deleteSubject: (t) => t('skillgraph.deleteSubject'),
  confirmDeleteSubject: (t) => t('skillgraph.confirmDeleteSubject'),
  pickSubject: (t) => t('skillgraph.pickSubject'),
  skills: (t) => t('skillgraph.skills'),
  skillTitle: (t) => t('skillgraph.skillTitle'),
  skillDescription: (t) => t('skillgraph.skillDescription'),
  addSkill: (t) => t('skillgraph.addSkill'),
  saveSkill: (t) => t('skillgraph.saveSkill'),
  editSkill: (t) => t('skillgraph.editSkill'),
  cancel: (t) => t('skillgraph.cancel'),
  deleteSkill: (t) => t('skillgraph.deleteSkill'),
  noSkills: (t) => t('skillgraph.noSkills'),
  needsFirst: (t, vars) => t('skillgraph.needsFirst', vars),
  leadsTo: (t, vars) => t('skillgraph.leadsTo', vars),
  links: (t) => t('skillgraph.links'),
  linkFrom: (t) => t('skillgraph.linkFrom'),
  linkTo: (t) => t('skillgraph.linkTo'),
  addLink: (t) => t('skillgraph.addLink'),
  noLinks: (t) => t('skillgraph.noLinks'),
  removeLink: (t) => t('skillgraph.removeLink'),
  linkRow: (t, vars) => t('skillgraph.linkRow', vars),
  redundant: (t) => t('skillgraph.redundant'),
  redundantNote: (t) => t('skillgraph.redundantNote'),
  deleteAsk: (t, vars) => t('skillgraph.deleteAsk', vars),
  reconnect: (t) => t('skillgraph.reconnect'),
  remove: (t) => t('skillgraph.remove'),
  counts: (t, vars) => t('skillgraph.counts', vars),
  loading: (t) => t('skillgraph.loading'),
  failed: (t) => t('skillgraph.failed'),
  'refused.empty-title': (t) => t('skillgraph.refused.empty-title'),
  'refused.title-too-long': (t) => t('skillgraph.refused.title-too-long'),
  'refused.description-too-long': (t) => t('skillgraph.refused.description-too-long'),
  'refused.too-many-nodes': (t) => t('skillgraph.refused.too-many-nodes'),
  'refused.title-clash': (t) => t('skillgraph.refused.title-clash'),
  'refused.empty-name': (t) => t('skillgraph.refused.empty-name'),
  'refused.name-too-long': (t) => t('skillgraph.refused.name-too-long'),
  'refused.name-clash': (t) => t('skillgraph.refused.name-clash'),
  'refused.too-many-subjects': (t) => t('skillgraph.refused.too-many-subjects'),
  'refused.self-edge': (t) => t('skillgraph.refused.self-edge'),
  'refused.duplicate': (t) => t('skillgraph.refused.duplicate'),
  'refused.missing-node': (t) => t('skillgraph.refused.missing-node'),
  'refused.too-many-edges': (t) => t('skillgraph.refused.too-many-edges'),
  'refused.cycle': (t) => t('skillgraph.refused.cycle'),
  'refused.subject-not-found': (t) => t('skillgraph.refused.subject-not-found'),
  'refused.node-not-found': (t) => t('skillgraph.refused.node-not-found'),
  'refused.edge-not-found': (t) => t('skillgraph.refused.edge-not-found'),
} satisfies Record<SkillGraphCopyKey, (t: Translator['t'], vars: Vars) => string>

/** The route's error codes, which arrive as data and so cannot be a literal key at the call site. */
const REFUSAL_KEYS: Record<string, SkillGraphCopyKey> = {
  'empty-title': 'refused.empty-title',
  'title-too-long': 'refused.title-too-long',
  'description-too-long': 'refused.description-too-long',
  'too-many-nodes': 'refused.too-many-nodes',
  'title-clash': 'refused.title-clash',
  'empty-name': 'refused.empty-name',
  'name-too-long': 'refused.name-too-long',
  'name-clash': 'refused.name-clash',
  'too-many-subjects': 'refused.too-many-subjects',
  'self-edge': 'refused.self-edge',
  duplicate: 'refused.duplicate',
  'missing-node': 'refused.missing-node',
  'too-many-edges': 'refused.too-many-edges',
  cycle: 'refused.cycle',
  'subject-not-found': 'refused.subject-not-found',
  'node-not-found': 'refused.node-not-found',
  'edge-not-found': 'refused.edge-not-found',
}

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

/** The text for a key in a locale, with the `{name}` holes filled. */
export function skillGraphText(
  locale: SkillGraphLocale,
  key: SkillGraphCopyKey,
  vars: Vars = {},
): string {
  // `t` is a closure, not a method bound to the translator object, so it detaches safely;
  // `form-strings.ts` destructures it the same way.
  return TEXT[key](translatorFor(locale).t, vars)
}

/** The refusal copy for a route error code, or the generic failure line for one the screen does not know. */
export function skillGraphRefusal(locale: SkillGraphLocale, code: string | undefined): string {
  const key = code ? REFUSAL_KEYS[code] : undefined
  return skillGraphText(locale, key ?? 'failed')
}

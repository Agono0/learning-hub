/**
 * A readable changelog for a course, in English and Arabic (spec 20.26 LMS-241..244).
 *
 * Every change reads as one plain line: added, removed, moved with its detail
 * in brackets, reordered naming the plural entity and the parent, and changed
 * with the field and the old and new value around an arrow. Values are clipped
 * to sixty characters and never contain a line break. The document has a title,
 * a counts line and sections in a fixed entity order, and an identical diff
 * gives a document that says there are no changes. The lines exist in English
 * and Arabic, because a learner reading Arabic should not get an English
 * changelog. A label is data: it is inserted as text, escaped for display, and
 * never turned into a live link or run.
 *
 * Pure: the caller renders or saves the text.
 */

export const CLIP = 60
export const LABEL_VIEW_MAX = 200

export type Locale = 'en' | 'ar'

export const ENTITY_ORDER = [
  'course',
  'skill',
  'module',
  'lesson',
  'exercise',
  'project',
  'stage',
  'exam',
] as const
export type Entity = (typeof ENTITY_ORDER)[number]

export type ChangeKind = 'added' | 'removed' | 'changed' | 'moved' | 'reordered'

export interface Change {
  kind: ChangeKind
  entity: Entity
  key: string
  label: string
  field?: string
  before?: unknown
  after?: unknown
  detail?: { from: string; to: string }
}

const PLURAL: Record<Locale, Record<Entity, string>> = {
  en: {
    course: 'courses',
    skill: 'skills',
    module: 'modules',
    lesson: 'lessons',
    exercise: 'exercises',
    project: 'projects',
    stage: 'stages',
    exam: 'exams',
  },
  ar: {
    course: 'المقررات',
    skill: 'المهارات',
    module: 'الوحدات',
    lesson: 'الدروس',
    exercise: 'التمارين',
    project: 'المشاريع',
    stage: 'المراحل',
    exam: 'الامتحانات',
  },
}

const NOUN: Record<Locale, Record<Entity, string>> = {
  en: {
    course: 'course',
    skill: 'skill',
    module: 'module',
    lesson: 'lesson',
    exercise: 'exercise',
    project: 'project',
    stage: 'stage',
    exam: 'exam',
  },
  ar: {
    course: 'المقرر',
    skill: 'المهارة',
    module: 'الوحدة',
    lesson: 'الدرس',
    exercise: 'التمرين',
    project: 'المشروع',
    stage: 'المرحلة',
    exam: 'الامتحان',
  },
}

const UNKNOWN_ENTITY: Record<Locale, string> = { en: 'unknown', ar: 'غير معروف' }
const UNSET: Record<Locale, string> = { en: 'unset', ar: 'غير محدد' }
const NO_CHANGES: Record<Locale, string> = { en: 'No changes.', ar: 'لا توجد تغييرات.' }
const DEFAULT_TITLE: Record<Locale, string> = { en: 'Course changes', ar: 'تغييرات المقرر' }

/** Values are one line, clipped at sixty characters, and never carry a break. */
export function show(value: unknown, locale: Locale = 'en'): string {
  if (value === undefined || value === null || value === '') return UNSET[locale]
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= CLIP ? flat : `${flat.slice(0, CLIP - 1)}…`
}

/** A label is text: it is escaped for display and never becomes a link or a tag. */
export function escapeLabel(label: string): string {
  return label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** A label over two hundred characters is clipped in the view. */
export function labelForView(label: string): string {
  return label.length <= LABEL_VIEW_MAX ? label : `${label.slice(0, LABEL_VIEW_MAX - 1)}…`
}

const quoted = (label: string, locale: Locale): string =>
  locale === 'ar' ? `«${label}»` : `"${label}"`

export function describeChange(change: Change, locale: Locale = 'en'): string {
  const noun = NOUN[locale][change.entity] ?? UNKNOWN_ENTITY[locale]
  const label = quoted(change.label, locale)
  switch (change.kind) {
    case 'added':
      return locale === 'ar' ? `أُضيف ${noun} ${label}` : `Added ${noun} ${label}`
    case 'removed':
      return locale === 'ar' ? `حُذف ${noun} ${label}` : `Removed ${noun} ${label}`
    case 'moved':
      return locale === 'ar'
        ? `نُقل ${noun} ${label} (من ${change.detail?.from ?? UNSET.ar} إلى ${change.detail?.to ?? UNSET.ar})`
        : `Moved ${noun} ${label} (from ${change.detail?.from ?? UNSET.en} to ${change.detail?.to ?? UNSET.en})`
    case 'reordered':
      return locale === 'ar'
        ? `أُعيد ترتيب ${PLURAL[locale][change.entity] ?? UNKNOWN_ENTITY.ar} في ${label}`
        : `Reordered ${PLURAL[locale][change.entity] ?? UNKNOWN_ENTITY.en} in ${label}`
    case 'changed':
      return locale === 'ar'
        ? `تغيّر ${change.field ?? UNSET.ar} في ${label}: ${show(change.before, locale)} ← ${show(change.after, locale)}`
        : `Changed ${change.field ?? UNSET.en} in ${label}: ${show(change.before, locale)} → ${show(change.after, locale)}`
  }
}

export function countsLine(changes: readonly Change[], locale: Locale = 'en'): string {
  const count = (kind: ChangeKind): number => changes.filter((c) => c.kind === kind).length
  if (locale === 'ar') {
    return `${count('added')} مضاف، ${count('removed')} محذوف، ${count('changed')} متغيّر، ${count('moved')} منقول، ${count('reordered')} معاد ترتيبه`
  }
  return `${count('added')} added, ${count('removed')} removed, ${count('changed')} changed, ${count('moved')} moved, ${count('reordered')} reordered`
}

/** Sections follow the fixed entity order, and only entities with changes appear. */
export function changelogDocument(input: {
  changes: readonly Change[]
  locale?: Locale
  title?: string
}): string {
  const locale = input.locale ?? 'en'
  const title = input.title ?? DEFAULT_TITLE[locale]
  if (input.changes.length === 0) return `# ${title}\n\n${NO_CHANGES[locale]}\n`
  const lines = [`# ${title}`, '', countsLine(input.changes, locale), '']
  for (const entity of ENTITY_ORDER) {
    const section = input.changes.filter((c) => c.entity === entity)
    if (section.length === 0) continue
    lines.push(`## ${PLURAL[locale][entity]}`, '')
    for (const change of section) lines.push(`- ${describeChange(change, locale)}`)
    lines.push('')
  }
  return `${lines.join('\n')}\n`
}

/** What a learner sees when an update lands: the counts and the first five changes. */
export function updateSummary(input: { changes: readonly Change[]; locale?: Locale }): {
  counts: string
  shown: string[]
  more: number
  fullList: boolean
} {
  const locale = input.locale ?? 'en'
  const ordered = [...input.changes].sort(
    (a, b) => ENTITY_ORDER.indexOf(a.entity) - ENTITY_ORDER.indexOf(b.entity),
  )
  const shown = ordered.slice(0, 5).map((c) => describeChange(c, locale))
  return {
    counts: countsLine(input.changes, locale),
    shown,
    more: Math.max(0, ordered.length - 5),
    fullList: ordered.length > 5,
  }
}

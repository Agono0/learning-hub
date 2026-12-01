/**
 * The language a course is written in, and how it relates to the app language (spec LMS-184 to
 * LMS-186). The column `courses.language` has existed and stayed empty; this module is what makes
 * it a tag with a meaning: a value a filter can match exactly, a course with no value that reads
 * as "not stated" rather than English, and a track whose courses differ that says so.
 */

/** The tags the product writes. A tag is a language, not a country, so a language with no single
 * country still reads correctly. */
export const COURSE_LANGUAGE_TAGS = [
  'ar',
  'bn',
  'de',
  'en',
  'es',
  'fa',
  'fr',
  'hi',
  'id',
  'ms',
  'pt',
  'ru',
  'tr',
  'ur',
  'zh',
] as const

export type CourseLanguageTag = (typeof COURSE_LANGUAGE_TAGS)[number]

const TAG_PATTERN = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/

/** A stored value as a canonical tag: lower case, trimmed, region kept when it is well formed. */
export function normalizeCourseLanguage(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim().toLowerCase()
  if (trimmed.length === 0 || !TAG_PATTERN.test(trimmed)) return null
  return trimmed
}

/** True for a well formed tag; the curated list is a suggestion, not a gate on other languages. */
export function isCourseLanguageTag(value: unknown): boolean {
  return normalizeCourseLanguage(value) !== null
}

/** A course with no language is not assumed to be English: it reads as not stated. */
export function languageState(language: unknown): {
  stated: boolean
  tag: string | null
  key: string
} {
  const tag = normalizeCourseLanguage(language)
  return tag === null
    ? { stated: false, tag: null, key: 'l9.lang.notStated' }
    : { stated: true, tag, key: `l9.lang.${tag}` }
}

/** The line a learner reads when the course is written in another language than the app's. */
export function courseLanguageLine(
  courseLanguage: unknown,
  appLanguage: unknown,
): { shown: boolean; key: string; tag: string | null } {
  const state = languageState(courseLanguage)
  if (!state.stated) return { shown: true, key: 'l9.lang.notStated', tag: null }
  const app = normalizeCourseLanguage(appLanguage) ?? 'en'
  if (state.tag === app) return { shown: false, key: '', tag: state.tag }
  return { shown: true, key: 'l9.lang.otherLine', tag: state.tag }
}

/** Publishing needs a language, and the refusal names the field rather than the screen. */
export function publishLanguageProblem(
  language: unknown,
): { field: 'language'; code: 'language_required' } | null {
  return languageState(language).stated ? null : { field: 'language', code: 'language_required' }
}

/** A track whose courses differ states that instead of borrowing one course's language. */
export function trackLanguageState(languages: readonly unknown[]): 'none' | 'one' | 'mixed' {
  const tags = new Set(
    languages.map((value) => normalizeCourseLanguage(value)).filter((t): t is string => t !== null),
  )
  if (tags.size === 0) return 'none'
  return tags.size === 1 ? 'one' : 'mixed'
}

export function trackLanguageLine(languages: readonly unknown[]): string {
  const state = trackLanguageState(languages)
  if (state === 'mixed') return 'l9.lang.trackMixed'
  if (state === 'one') return 'l9.lang.trackOne'
  return 'l9.lang.trackNone'
}

/** Changing the language of a course people are already in carries the usual change notice. */
export function languageChangeNotice(
  published: boolean,
  from: unknown,
  to: unknown,
): string | null {
  const next = normalizeCourseLanguage(to)
  if (next === null) return null
  if (!published) return null
  return normalizeCourseLanguage(from) === next ? null : 'l9.lang.changeNotice'
}

/** The app does not machine translate lesson text, and says so where a reader might expect it. */
export const MACHINE_TRANSLATION = {
  applied: false,
  statementKey: 'l9.lang.noTranslate',
  browserTranslationBlocked: false,
} as const

/** The catalogue filter: a chosen tag shows those courses and states how many it hid. */
export function filterByLanguage<T extends { language?: unknown }>(
  courses: readonly T[],
  wanted: string | null,
): { shown: T[]; excluded: number } {
  const tag = normalizeCourseLanguage(wanted)
  if (tag === null) return { shown: [...courses], excluded: 0 }
  const shown = courses.filter((course) => normalizeCourseLanguage(course.language) === tag)
  return { shown, excluded: courses.length - shown.length }
}

/** A filter never reorders: the same courses keep their order and only the hidden ones leave. */
export function filterKeepsOrder<T extends { language?: unknown }>(
  courses: readonly T[],
  wanted: string | null,
): boolean {
  const { shown } = filterByLanguage(courses, wanted)
  const order = courses.filter((course) => shown.includes(course))
  return shown.every((course, index) => order[index] === course)
}

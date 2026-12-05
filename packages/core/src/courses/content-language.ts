/**
 * The interface language and the content language, kept apart (spec LMS-186). Interface strings come
 * from the app language; lesson text comes from the course and is never rewritten. A paragraph's
 * direction comes from the text's own script, not from the interface, so an Arabic lesson inside an
 * English interface still reads right to left and a Latin term inside an Arabic lesson keeps its
 * direction. Numbers, dates and durations follow the app's format, per PLN-270.
 */
import { textDirection } from '../blocks/live-preview'
import { normalizeCourseLanguage } from './language'

export type Direction = 'ltr' | 'rtl'

/**
 * The direction of a piece of content: from its own first strong character, then from the course
 * language when the text carries no letters, and ltr as the last resort. The interface language is
 * never consulted, so the same lesson reads the same way in every interface.
 */
export function contentDirection(text: string, courseLanguage?: unknown): Direction {
  const own = textDirection(text)
  if (own !== null) return own
  const tag = normalizeCourseLanguage(courseLanguage)
  return tag === 'ar' || tag === 'he' || tag === 'fa' || tag === 'ur' ? 'rtl' : 'ltr'
}

/** True when a run of text keeps its own direction inside a paragraph of the other one. */
export function isDirectionSwitch(text: string, paragraphDirection: Direction): boolean {
  const own = textDirection(text)
  return own !== null && own !== paragraphDirection
}

/**
 * Numbers, dates and durations follow the app's format. This formats for display only; the lesson's
 * own text is never touched, so a number written in the lesson stays as the author wrote it.
 */
export function formatNumberForApp(value: number, appLanguage: unknown): string {
  const tag = normalizeCourseLanguage(appLanguage) ?? 'en'
  try {
    return new Intl.NumberFormat(tag).format(value)
  } catch {
    return new Intl.NumberFormat('en').format(value)
  }
}

export function formatDurationForApp(minutes: number, appLanguage: unknown): string {
  const tag = normalizeCourseLanguage(appLanguage) ?? 'en'
  try {
    const list = new Intl.ListFormat(tag, { style: 'long', type: 'unit' })
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    const parts: string[] = []
    if (hours > 0) parts.push(`${formatNumberForApp(hours, tag)} h`)
    if (rest > 0) parts.push(`${formatNumberForApp(rest, tag)} min`)
    return parts.length > 0 ? list.format(parts) : formatNumberForApp(0, tag)
  } catch {
    return `${formatNumberForApp(minutes, 'en')} min`
  }
}

/** A date shown beside a lesson follows the app's format, not the course language. */
export function formatDateForApp(value: number | Date, appLanguage: unknown): string {
  const tag = normalizeCourseLanguage(appLanguage) ?? 'en'
  try {
    return new Intl.DateTimeFormat(tag, { dateStyle: 'medium' }).format(value)
  } catch {
    return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(value)
  }
}

/** A deck whose cards came from courses in more than one language states that it does. */
export function deckLanguageState(languages: readonly unknown[]): 'none' | 'one' | 'mixed' {
  const tags = new Set(
    languages
      .map((value) => normalizeCourseLanguage(value))
      .filter((tag): tag is string => tag !== null),
  )
  if (tags.size === 0) return 'none'
  return tags.size === 1 ? 'one' : 'mixed'
}

export function deckLanguageLine(languages: readonly unknown[]): string {
  const state = deckLanguageState(languages)
  if (state === 'mixed') return 'l9.lang.deckMixed'
  if (state === 'one') return 'l9.lang.deckOne'
  return 'l9.lang.deckNone'
}

/** The app never rewrites lesson text to fit the interface, and this is the one place that says it. */
export const LESSON_TEXT_IS_NEVER_REWRITTEN = {
  rewrites: false,
  punctuationRewritten: false,
  statementKey: 'l9.lang.neverRewritten',
} as const

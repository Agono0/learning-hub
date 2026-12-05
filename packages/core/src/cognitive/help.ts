/**
 * Learning HUB — Help in context (OBS-007).
 *
 * A complex setting carries one plain sentence and a link to the page that
 * explains it. Both, never one: a tooltip alone is unreadable on a phone and
 * invisible to a screen reader (rule 5), and a link alone makes the person
 * leave the screen to find out what the switch does.
 *
 * The sentence is a catalog key, not a literal, and the topic list is checked
 * in both shipped locales — a help line that exists only in English is a
 * missing translation, and `missingHelpTranslations` makes that visible
 * instead of letting it ship as an English string in an Arabic screen.
 *
 * Search reuses the palette's fold so "focus" finds "Focus mode" and
 * "طريقة" finds the Arabic keyword on the same topic.
 */
import { foldCommandText } from '../commands/fuzzy'
import { CATALOGS, SUPPORTED_LOCALES, type SupportedLocale } from '../i18n'

export interface HelpTopic {
  /** Stable id; a setting whose id matches gets this help automatically. */
  id: string
  /** Catalog key for the one-line explanation. */
  lineKey: string
  /** In-app page that explains the topic in full. */
  page: string
  /** Extra search words per shipped locale. */
  keywords: { en: readonly string[] } & Partial<Record<SupportedLocale, readonly string[]>>
}

/** Topics the settings screens can point at. */
export const HELP_TOPICS: readonly HelpTopic[] = [
  {
    id: 'focus-mode',
    lineKey: 'cognitive.help.focusMode.line',
    page: '/help/focus-mode',
    keywords: { en: ['focus', 'distraction', 'quiet'], ar: ['تركيز', 'مقاطعات', 'هدوء'] },
  },
  {
    id: 'simple-mode',
    lineKey: 'cognitive.help.simpleMode.line',
    page: '/help/simple-mode',
    keywords: { en: ['simple', 'advanced', 'fewer'], ar: ['بسيط', 'متقدم', 'أقل'] },
  },
  {
    id: 'notification-cap',
    lineKey: 'cognitive.help.notificationCap.line',
    page: '/help/notification-cap',
    keywords: { en: ['notifications', 'cap', 'limit'], ar: ['إشعارات', 'حد', 'سقف'] },
  },
  {
    id: 'undo-window',
    lineKey: 'cognitive.help.undoWindow.line',
    page: '/help/undo-window',
    keywords: { en: ['undo', 'restore', 'delete'], ar: ['تراجع', 'استعادة', 'حذف'] },
  },
]

export interface HelpEntry {
  settingId: string
  lineKey: string
  href: string
}

/** The help a setting shows: one sentence plus where to read more. */
export function helpForSetting(
  settingId: string,
  topics: readonly HelpTopic[] = HELP_TOPICS,
): HelpEntry | null {
  const topic = topics.find((entry) => entry.id === settingId)
  if (!topic) return null
  return { settingId, lineKey: topic.lineKey, href: topic.page }
}

/** A tooltip with no link, or a link with no sentence, is not help (rule 5). */
export function isTooltipOnly(entry: { lineKey?: string; href?: string }): boolean {
  return !entry.lineKey || !entry.href
}

/**
 * Searches the topics in the reader's locale plus the English words, so a
 * person typing English into an Arabic UI still finds the page (rule 3).
 */
export function searchHelp(
  query: string,
  topics: readonly HelpTopic[] = HELP_TOPICS,
  locale: SupportedLocale = 'en',
  catalogs: Record<string, Record<string, string>> = CATALOGS,
): HelpTopic[] {
  const needle = foldCommandText(query.trim())
  if (!needle) return [...topics]
  return topics.filter((topic) => {
    const words = [topic.id, ...topic.keywords.en, ...(topic.keywords[locale] ?? [])]
    const line = catalogs[locale]?.[topic.lineKey] ?? ''
    const english = catalogs.en?.[topic.lineKey] ?? ''
    return [line, english, ...words].some((text) => foldCommandText(text).includes(needle))
  })
}

/**
 * Catalog keys a topic is missing in a shipped locale (rule 4: both
 * languages). Empty means every topic explains itself in English and Arabic.
 */
export function missingHelpTranslations(
  topics: readonly HelpTopic[] = HELP_TOPICS,
  catalogs: Record<string, Record<string, string>> = CATALOGS,
): string[] {
  const missing: string[] = []
  for (const topic of topics) {
    for (const locale of SUPPORTED_LOCALES) {
      if (!catalogs[locale]?.[topic.lineKey]) missing.push(`${locale}:${topic.lineKey}`)
    }
  }
  return missing
}

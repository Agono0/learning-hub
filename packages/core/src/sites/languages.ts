/**
 * A site in more than one language (MSL-001/MSL-002, spec 14.121).
 *
 * A site declares its languages with one primary; each page belongs to exactly
 * one language and may name its counterpart in another. A bilingual page is two
 * pages linked as counterparts, because a half-and-half page serves neither
 * reader.
 *
 * The honesty rules live here, away from the render:
 *
 * - The switcher offers only the languages the current page actually has a
 *   counterpart in, and marks the rest "not yet available" instead of dropping
 *   the visitor on the home page in another language.
 * - The primary language is the fallback for content that exists only there:
 *   the honest version of "we lack this in your language" is the page we have.
 * - The gap list counts published pages only, and a page marked as needing no
 *   translation leaves it, because some pages are languageless and the list
 *   exists to serve the owner rather than to nag.
 */

/** The name of a language in its own language, so a switcher never translates
 * a language's own name into another one. */
const OWN_NAMES: Record<string, string> = {
  en: 'English',
  ar: 'العربية',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
  tr: 'Türkçe',
  ur: 'اردو',
  fa: 'فارسی',
  hi: 'हिन्दी',
  pt: 'Português',
  ru: 'Русский',
  zh: '中文',
  ja: '日本語',
  id: 'Bahasa Indonesia',
  sw: 'Kiswahili',
}

/** The language's own name, or the code itself when we have no name for it:
 * printing a raw code is better than inventing a translation. */
export function languageOwnName(code: string): string {
  const key = (code ?? '').trim().toLowerCase().split('-')[0]
  return OWN_NAMES[key] ?? (code ?? '').trim()
}

/** One page as the language logic needs it. */
export interface LocalizedPage {
  pageId: string
  /** The page's language code; empty when the owner never set one. */
  language: string
  /** The counterpart page in another language, when the owner linked one. */
  counterpartPageId?: string | null
  /** True for a page the owner marked as needing no translation (a photo
   * page, a map): it leaves the gap list. */
  noTranslationNeeded?: boolean
  /** Drafts are not a gap a visitor can fall into (MSL-002 rule 1). */
  published?: boolean
}

export type SwitcherState = 'current' | 'available' | 'not_available'

export interface SwitcherOption {
  language: string
  /** The language's own name, never a translation of it. */
  name: string
  state: SwitcherState
  /** The page the option leads to: this page, its counterpart, or null when
   * there is nothing to lead to. */
  pageId: string | null
}

/**
 * The switcher for one page. The current page's own language is `current`; a
 * language with a linked counterpart is `available` and leads to it; anything
 * else is `not_available` with no target, so the render can grey it and say so
 * rather than pretending (rule 2).
 */
export function switcherFor(
  page: LocalizedPage,
  pages: readonly LocalizedPage[],
  languages: readonly string[],
): SwitcherOption[] {
  const byId = new Map(pages.map((p) => [p.pageId, p]))
  return languages.map((language) => {
    const name = languageOwnName(language)
    if (language === page.language) {
      return { language, name, state: 'current' as const, pageId: page.pageId }
    }
    const counterpart = page.counterpartPageId ? byId.get(page.counterpartPageId) : undefined
    if (counterpart && counterpart.language === language) {
      return { language, name, state: 'available' as const, pageId: counterpart.pageId }
    }
    return { language, name, state: 'not_available' as const, pageId: null }
  })
}

/**
 * Which page a visitor asking for `language` gets. A page that exists in that
 * language is served; otherwise the primary page is served, with no redirect
 * games, and the caller says so (rule 3).
 */
export function resolvePageForLanguage(input: {
  page: LocalizedPage
  pages: readonly LocalizedPage[]
  language: string
  primaryLanguage: string
}): { pageId: string; language: string; fallback: boolean } {
  const { page, pages, language, primaryLanguage } = input
  if (language === page.language)
    return { pageId: page.pageId, language: page.language, fallback: false }
  const byId = new Map(pages.map((p) => [p.pageId, p]))
  const counterpart = page.counterpartPageId ? byId.get(page.counterpartPageId) : undefined
  if (counterpart && counterpart.language === language)
    return { pageId: counterpart.pageId, language, fallback: false }
  // No page in that language: serve the primary one we have.
  return { pageId: page.pageId, language: primaryLanguage, fallback: true }
}

export interface TranslationGap {
  language: string
  name: string
  /** Published pages with no counterpart in this language, and not marked as
   * needing none. */
  pages: string[]
}

/**
 * The owner's gap list (MSL-002): for each declared language, the published
 * pages that have no counterpart in it and were not marked as needing no
 * translation.
 */
export function translationGaps(
  pages: readonly LocalizedPage[],
  languages: readonly string[],
  primaryLanguage: string,
): TranslationGap[] {
  const byId = new Map(pages.map((p) => [p.pageId, p]))
  return languages
    .filter((language) => language !== primaryLanguage)
    .map((language) => {
      const missing = pages
        .filter((p) => p.published === true && p.language === primaryLanguage)
        .filter((p) => p.noTranslationNeeded !== true)
        .filter((p) => {
          const counterpart = p.counterpartPageId ? byId.get(p.counterpartPageId) : undefined
          return !(counterpart && counterpart.language === language)
        })
        .map((p) => p.pageId)
      return { language, name: languageOwnName(language), pages: missing }
    })
}

/** True when the gap list has nothing left to say, so the settings page can
 * stay quiet rather than showing an empty table. */
export function gapsAreClear(gaps: readonly TranslationGap[]): boolean {
  return gaps.every((gap) => gap.pages.length === 0)
}

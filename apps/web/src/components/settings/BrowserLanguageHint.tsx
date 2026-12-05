'use client'

/**
 * Settings > Language: what this browser asks for (FMT-006). The browser's language list only ever
 * suggests a locale: a choice the person made themselves is never changed here, and the switch
 * happens only when they press the button. The match runs the browser's preferences through the
 * core negotiation rules, so `ar-EG` and `ar-SA` both land on Arabic and a language the app does not
 * ship lands on nothing (no hint, rather than a wrong one).
 *
 * Copy is written in both interface languages in this file because the shared settings catalogs
 * belong to another lane.
 */
import { useEffect, useState } from 'react'
import { matchAcceptLanguage } from '@learning-hub/core/i18n/locale-negotiation'
import { LOCALE_CODES, findLocale } from '@learning-hub/core/i18n/locales'
import { Button } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

const SUPPORTED = LOCALE_CODES
type Lang = string

/**
 * Language names written in each interface language this file has copy for. A shipped language
 * with no entry here is named in its own script from the locale manifest, and a reader whose own
 * language has no copy here reads the English sentence: both are the fallback, not a gap.
 */
const NAMES: Record<string, Record<string, string>> = {
  en: { en: 'English', ar: 'Arabic' },
  ar: { en: 'الإنجليزية', ar: 'العربية' },
}

const COPY: Record<string, { line: (name: string) => string; action: (name: string) => string }> = {
  en: {
    line: (name) => `Your browser asks for ${name}.`,
    action: (name) => `Switch to ${name}`,
  },
  ar: {
    line: (name) => `متصفحك يطلب ${name}.`,
    action: (name) => `التبديل إلى ${name}`,
  },
}

/** The supported locale the browser's own list resolves to, or null when it has no usable list. */
export function browserLocale(languages: readonly string[]): Lang | null {
  if (languages.length === 0) return null
  // An Accept-Language style list: the browser's order is its priority, so give descending weights.
  const header = languages
    .map((tag, i) => `${tag};q=${Math.max(0.1, 1 - i * 0.1).toFixed(1)}`)
    .join(',')
  const match = matchAcceptLanguage(header, SUPPORTED, 'en')
  return SUPPORTED.includes(match as (typeof SUPPORTED)[number]) ? match : null
}

export function BrowserLanguageHint() {
  const stored = useStoredSetting<string>('language.locale')
  const [suggested, setSuggested] = useState<Lang | null>(null)

  useEffect(() => {
    setSuggested(browserLocale(typeof navigator === 'undefined' ? [] : (navigator.languages ?? [])))
  }, [])

  const current: Lang = SUPPORTED.includes(stored as (typeof SUPPORTED)[number]) ? stored : 'en'
  if (suggested === null || suggested === current) return null
  const name = NAMES[current]?.[suggested] ?? findLocale(suggested)?.nativeName ?? suggested
  const words = COPY[current] ?? COPY.en!
  return (
    <div
      data-testid="browser-language-hint"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200/70 px-3 py-2 text-sm text-tertiary dark:border-(--hub-border)"
    >
      <span>{words.line(name)}</span>
      <Button variant="ghost" onClick={() => writeStoredSetting('language.locale', suggested)}>
        {words.action(name)}
      </Button>
    </div>
  )
}

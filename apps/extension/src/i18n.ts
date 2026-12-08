/**
 * The extension's translator (CAP-28, CST-009, CAX-002).
 *
 * The extension used to keep its words in three English literal maps, in a product that ships
 * Arabic. Every one of those sentences is read while a session is locked, which is the worst place
 * to be in a language you do not read. This module is the one place the extension decides a
 * language and looks a sentence up.
 *
 * Two decisions, both here:
 * 1. Which locale. `chrome.i18n.getUILanguage()` (the browser's own language) unless the account
 *    setting overrides it, which the options page writes to `localeOverride` and the sync can fill
 *    from the account when the app starts sending one. `pickLocale` is shared with the blocked page
 *    and the date formatter, so a page never reads Arabic text with English dates.
 * 2. Which catalog. The lane maps this extension's screens use, bundled in — the worker, the popup,
 *    the options page and the blocked page are all bundled by esbuild, so the catalog is a build
 *    question, not a network one. Only the three lanes below are imported, not the merged catalog:
 *    the merged Arabic catalog is ~1.8 MB and none of it belongs in a popup. Each of the three is
 *    imported because a screen asks it for a key: `a16-extension-screens` owns every
 *    `capture.ext.*` sentence, `a16-site-access` holds the capability table's sentences and the
 *    first run lines, and `a16-capture-accessibility` holds the pairing errors. `a16-capture-settings`
 *    used to be imported too and no key in this extension ever came from it.
 *
 * The `ext-render` lane these imports used to name is gone: it carried no keys, and a lane that
 * carries no copy was removed from the tree (#5403, `fead55f7d`). Importing it was a TS2307 with
 * nothing behind it, so the import is gone too. The `capture.ext.*` copy the popup, the options page
 * and the blocked page ask for is in `a16-extension-screens`, in both locales, so a sentence reads
 * from the catalog instead of showing its key; anything still missing falls back to the key rather
 * than blanking a line.
 */
import { en as screensEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-extension-screens'
import { ar as screensAr } from '@learning-hub/core/i18n/catalogs/lanes/a16-extension-screens.ar'
import { en as siteAccessEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-site-access'
import { ar as siteAccessAr } from '@learning-hub/core/i18n/catalogs/lanes/a16-site-access.ar'
import { en as a11yEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-accessibility'
import { ar as a11yAr } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-accessibility.ar'

/** The two locales the extension can render. Everything else reads English. */
export type ExtensionLocale = 'en' | 'ar'

export type TextParams = Record<string, string | number>

/** The storage key the account (or the options page) sets to override the browser language. */
export const LOCALE_OVERRIDE_KEY = 'localeOverride'

/**
 * Every sentence the extension can show, per locale. The lanes are merged in the order the app
 * merges them (a later lane wins), and no key is in two of them (tests/i18n-lanes.test.ts).
 */
export const EXTENSION_CATALOGS: Record<ExtensionLocale, Record<string, string>> = {
  en: { ...siteAccessEn, ...a11yEn, ...screensEn },
  ar: { ...siteAccessAr, ...a11yAr, ...screensAr },
}

/** Arabic for anything starting `ar` (`ar`, `ar-EG`, `ar_SA`); English otherwise. */
export function pickLocale(language: string | null | undefined): ExtensionLocale {
  return language?.trim().toLowerCase().replace('_', '-').startsWith('ar') ? 'ar' : 'en'
}

/**
 * The locale to render: the stored override when it names a supported language, else the browser's
 * own. An override of "auto" (or anything unknown) means "ask the browser".
 */
export function resolveLocale(
  override: unknown,
  browserLanguage: string | null | undefined,
): ExtensionLocale {
  const stored = typeof override === 'string' ? override.trim().toLowerCase() : ''
  if (stored === 'ar' || stored === 'en') return stored
  return pickLocale(browserLanguage)
}

/** The browser's UI language, from the extension API when it is there. */
function browserLanguage(): string | null {
  try {
    const fromChrome = chrome.i18n?.getUILanguage?.()
    if (fromChrome) return fromChrome
  } catch {
    // A runtime without chrome.i18n (tests, or a page loaded outside the extension).
  }
  return typeof navigator === 'undefined' ? null : (navigator.language ?? null)
}

/**
 * The locale this page renders, read once at start. A module-level value is safe here because each
 * surface is its own document or worker; nothing switches language mid-page.
 */
let active: ExtensionLocale = 'en'

export function currentLocale(): ExtensionLocale {
  return active
}

export function setLocale(locale: ExtensionLocale): void {
  active = locale
}

/** True when the locale lays out right to left. */
export function directionOf(locale: ExtensionLocale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

/**
 * Reads the stored override (and the browser language), remembers the answer and returns it.
 * `store` is `chrome.storage.local` in every surface; tests pass their own.
 */
export async function loadLocale(store?: {
  get: (keys: string[]) => Promise<Record<string, unknown>>
}): Promise<ExtensionLocale> {
  const local = store ?? (typeof chrome === 'undefined' ? undefined : chrome.storage?.local)
  let override: unknown
  if (local) {
    try {
      override = (await local.get([LOCALE_OVERRIDE_KEY]))[LOCALE_OVERRIDE_KEY]
    } catch {
      // Storage unavailable: the browser language is still a decision.
    }
  }
  const locale = resolveLocale(override, browserLanguage())
  setLocale(locale)
  return locale
}

/**
 * The a11y port sentence names a fallback port ("using {fallback}") that only the caller that
 * replaced the port knows. A caller that has no `fallback` to give (the popup's field check, which
 * has not replaced anything yet) reads the screens lane's own port sentence instead, so a raw
 * `{fallback}` slot never reaches the page.
 */
const PORT_RANGE_KEY = 'capture.a11y.pairing.portRange'
const PORT_RANGE_NO_FALLBACK_KEY = 'capture.ext.popup.portRange'

/** The key whose sentence can be filled completely from `params`. */
function resolveKey(key: string, params: TextParams = {}): string {
  return key === PORT_RANGE_KEY && !('fallback' in params) ? PORT_RANGE_NO_FALLBACK_KEY : key
}

/**
 * The sentence for a template key in one locale, with {name} slots filled. An unknown key reads as
 * itself, which is how a missing translation shows up in development instead of blanking a line.
 */
export function translate(locale: ExtensionLocale, key: string, params: TextParams = {}): string {
  const template =
    EXTENSION_CATALOGS[locale][resolveKey(key, params)] ??
    EXTENSION_CATALOGS.en[resolveKey(key, params)] ??
    key
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  )
}

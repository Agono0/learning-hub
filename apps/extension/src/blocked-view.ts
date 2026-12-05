/**
 * The blocked page view (blocked.html, wired by blocked.ts). The service worker redirects blocked navigations here, and
 * `?reason=settings` when someone opens the browser's extensions or settings pages during a lock.
 * The view is a pure function of locale, reason, the stored lock and the clock, so it is tested
 * in Node.
 *
 * Copy follows the focus-lock word list: "focus lock", no blame, no "commitment". Since CAP-28 the
 * sentences come from the `a16-extension-screens` lane in both locales, not from a map here, and
 * the locale is the one ./i18n decides (browser language, account override), the same decision the
 * popup and the date formatter use.
 */
import { isLockActive, type StoredLock } from './state'
import { pickLocale, translate, type ExtensionLocale } from './i18n'

export type BlockedLocale = ExtensionLocale
export type BlockedReason = 'site' | 'settings'

export interface BlockedView {
  lang: BlockedLocale
  dir: 'ltr' | 'rtl'
  badge: string
  title: string
  body: string
  button: string
  footnote: string
  /** Where the return button goes: the configured app origin, never a fixed host. */
  href: string
  /** The localized end time, or null when no active lock is stored. */
  endsAtText: string | null
}

export { pickLocale }

/** `?reason=settings` selects the settings variant; anything else is the plain site block. */
export function pickReason(search: string): BlockedReason {
  return new URLSearchParams(search).get('reason') === 'settings' ? 'settings' : 'site'
}

/** Clock time of the lock end; the weekday is added when it is not today. */
export function formatEnd(endsAt: string, now: number, locale: BlockedLocale): string {
  const end = new Date(endsAt)
  const sameDay = end.toDateString() === new Date(now).toDateString()
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
    hour: 'numeric',
    minute: '2-digit',
    ...(sameDay ? {} : { weekday: 'short' }),
  }).format(end)
}

export function buildBlockedView(input: {
  locale: BlockedLocale
  reason: BlockedReason
  lock: StoredLock | null
  appOrigin: string
  now: number
}): BlockedView {
  const { locale } = input
  const timed = isLockActive(input.lock, input.now) && input.lock?.endsAt
  const endsAtText = timed ? formatEnd(input.lock!.endsAt!, input.now, locale) : null
  const bodyKey =
    input.reason === 'settings'
      ? endsAtText
        ? 'capture.ext.blocked.settingsTimed'
        : 'capture.ext.blocked.settingsOpen'
      : endsAtText
        ? 'capture.ext.blocked.siteTimed'
        : 'capture.ext.blocked.siteOpen'
  return {
    lang: locale,
    dir: locale === 'ar' ? 'rtl' : 'ltr',
    badge: translate(locale, 'capture.ext.blocked.badge'),
    title: translate(
      locale,
      input.reason === 'settings'
        ? 'capture.ext.blocked.settingsTitle'
        : 'capture.ext.blocked.siteTitle',
    ),
    body: translate(locale, bodyKey, { time: endsAtText ?? '' }),
    button: translate(locale, 'capture.ext.blocked.button'),
    footnote: translate(locale, 'capture.ext.blocked.footnote'),
    href: `${input.appOrigin}/focus`,
    endsAtText,
  }
}

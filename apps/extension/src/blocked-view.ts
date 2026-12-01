/**
 * The blocked page view (blocked.html, wired by blocked.ts). The service worker redirects blocked navigations here, and
 * `?reason=settings` when someone opens the browser's extensions or settings pages during a lock.
 * The view is a pure function of locale, reason, the stored lock and the clock, so it is tested
 * in Node.
 *
 * Copy follows the focus-lock word list: "focus lock", no blame, no "commitment".
 */
import { isLockActive, type StoredLock } from './state'

export type BlockedLocale = 'en' | 'ar'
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

const COPY = {
  en: {
    badge: 'Focus lock is on',
    siteTitle: 'This site is paused for your focus session',
    siteTimed:
      'Your focus lock runs until {time}. You can go back to Learning HUB or to a site you allowed.',
    siteOpen: 'Your focus lock is on. You can go back to Learning HUB or to a site you allowed.',
    settingsTitle: 'Browser settings are closed for now',
    settingsTimed:
      'Extensions and browser settings stay closed until {time}, so the lock keeps working. They open again right after.',
    settingsOpen: 'Extensions and browser settings stay closed while your focus lock is on.',
    button: 'Return to Learning HUB',
    footnote: 'Take a breath. You can pick this up again when the lock ends.',
  },
  ar: {
    badge: 'قفل التركيز يعمل',
    siteTitle: 'هذا الموقع متوقف خلال جلسة تركيزك',
    siteTimed: 'قفل التركيز يستمر حتى {time}. يمكنك العودة إلى Learning HUB أو إلى موقع سمحت به.',
    siteOpen: 'قفل التركيز يعمل الآن. يمكنك العودة إلى Learning HUB أو إلى موقع سمحت به.',
    settingsTitle: 'إعدادات المتصفح مغلقة الآن',
    settingsTimed:
      'تبقى الإضافات وإعدادات المتصفح مغلقة حتى {time} ليظل القفل يعمل. وتُفتح مباشرة بعد ذلك.',
    settingsOpen: 'تبقى الإضافات وإعدادات المتصفح مغلقة ما دام قفل التركيز يعمل.',
    button: 'العودة إلى Learning HUB',
    footnote: 'خذ نفسًا عميقًا. يمكنك المتابعة عندما ينتهي القفل.',
  },
} as const

/** Arabic when the browser language is Arabic, English otherwise. */
export function pickLocale(language: string | undefined): BlockedLocale {
  return language?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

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
  const c = COPY[input.locale]
  const timed = isLockActive(input.lock, input.now) && input.lock?.endsAt
  const endsAtText = timed ? formatEnd(input.lock!.endsAt!, input.now, input.locale) : null
  const template =
    input.reason === 'settings'
      ? endsAtText
        ? c.settingsTimed
        : c.settingsOpen
      : endsAtText
        ? c.siteTimed
        : c.siteOpen
  return {
    lang: input.locale,
    dir: input.locale === 'ar' ? 'rtl' : 'ltr',
    badge: c.badge,
    title: input.reason === 'settings' ? c.settingsTitle : c.siteTitle,
    body: template.replace('{time}', endsAtText ?? ''),
    button: c.button,
    footnote: c.footnote,
    href: `${input.appOrigin}/focus`,
    endsAtText,
  }
}

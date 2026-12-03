/**
 * The offline banner's words, in English and Arabic (spec 16.76 UIC-003 rule 6, acceptance
 * "the banner and dismiss label show in Arabic").
 *
 * Kept beside the component rather than in the shared catalogs so this change adds no line to a
 * file other work also edits, following the practice studio's pattern: `offlineBannerTranslator`
 * layers these over the shared catalogs, so a shared key still resolves and an Arabic miss falls
 * back to English. The banner splits its sentence in two because the first part is the strong one.
 */
import { CATALOGS, type Translator } from '@learning-hub/core/i18n/index'
import { createAppTranslator } from '@/lib/app-translator'

export const offlineBannerEn: Record<string, string> = {
  'offlineBanner.title': "You're offline.",
  'offlineBanner.body':
    'Saved data still works. Changes that need the server will show an error until you reconnect.',
  'offlineBanner.dismiss': 'Dismiss offline notice',
}

export const offlineBannerAr: Record<string, string> = {
  'offlineBanner.title': 'أنت غير متصل بالإنترنت.',
  'offlineBanner.body':
    'البيانات المحفوظة تعمل كما هي. التغييرات التي تحتاج إلى الخادم ستظهر خطأً حتى تعود للاتصال.',
  'offlineBanner.dismiss': 'إغلاق تنبيه عدم الاتصال',
}

export function offlineBannerTranslator(locale: string, numerals: string): Translator {
  return createAppTranslator(locale, numerals, {
    catalogs: {
      en: { ...CATALOGS.en, ...offlineBannerEn },
      ar: { ...CATALOGS.ar, ...offlineBannerAr },
    },
  })
}

export interface OfflineBannerTexts {
  title: string
  body: string
  dismiss: string
  dir: 'ltr' | 'rtl'
}

/**
 * Everything the banner shows, resolved for a locale. The component renders exactly this, so the
 * tests can read the strings that actually reach the screen without a DOM.
 */
export function offlineBannerTexts(locale: string, numerals: string): OfflineBannerTexts {
  const { t, dir } = offlineBannerTranslator(locale, numerals)
  return {
    title: t('offlineBanner.title'),
    body: t('offlineBanner.body'),
    dismiss: t('offlineBanner.dismiss'),
    dir,
  }
}

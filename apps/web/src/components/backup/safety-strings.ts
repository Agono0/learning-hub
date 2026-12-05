/**
 * Words for the safety copies screen. Local to the screen so no shared catalog file changes.
 *
 * A number goes in as a number, through the app's own count formatter, so a thousand copies reads
 * "1,000" and a value that is not finite reads as a dash. These are the screen's own strings rather
 * than catalog entries, so the translator's param path - which would also isolate the number in an
 * Arabic sentence - is not available here; this is the same rule applied by hand, and moving the
 * table into a catalog is what would buy the isolation.
 */
import { formatCount } from '@/lib/count-format'

export type SafetyLocale = 'en' | 'ar'

export const SAFETY_STRINGS: Record<SafetyLocale, Record<string, string>> = {
  en: {
    title: 'Safety copies',
    subtitle:
      'Before a Full Replace restore, a copy of your current data is kept here. Put one back if you restored the wrong file.',
    empty: 'No safety copies yet. One is made the next time you run a Full Replace restore.',
    loading: 'Loading safety copies',
    failed: 'Could not load the safety copies. Try again.',
    reasonReplace: 'Before a Full Replace restore',
    reasonUndo: 'Before putting a copy back',
    minute: '{n} min ago',
    hour: '{n} h ago',
    day: '{n} d ago',
    size: '{n} KB',
    putBack: 'Put this copy back',
    confirmLabel: 'Type UNDO to replace your current data with this copy',
    confirmGo: 'Replace with this copy',
    cancel: 'Cancel',
    working: 'Restoring',
    done: 'The copy was put back. Your current data was kept as a new safety copy first.',
    keep: 'The newest 3 copies are kept.',
  },
  ar: {
    title: 'النسخ الاحتياطية الآمنة',
    subtitle:
      'قبل استعادة بالاستبدال الكامل نحفظ هنا نسخة من بياناتك الحالية. أعد إحداها إذا استعدت الملف الخطأ.',
    empty: 'لا توجد نسخ آمنة بعد. تُنشأ نسخة عند أول استعادة بالاستبدال الكامل.',
    loading: 'جارٍ تحميل النسخ الآمنة',
    failed: 'تعذّر تحميل النسخ الآمنة. حاول مرة أخرى.',
    reasonReplace: 'قبل استعادة بالاستبدال الكامل',
    reasonUndo: 'قبل إعادة نسخة',
    minute: 'منذ {n} د',
    hour: 'منذ {n} س',
    day: 'منذ {n} ي',
    size: '{n} ك.ب',
    putBack: 'أعد هذه النسخة',
    confirmLabel: 'اكتب UNDO لاستبدال بياناتك الحالية بهذه النسخة',
    confirmGo: 'استبدل بهذه النسخة',
    cancel: 'إلغاء',
    working: 'جارٍ الاستعادة',
    done: 'أُعيدت النسخة. حُفظت بياناتك الحالية أولاً كنسخة آمنة جديدة.',
    keep: 'نحتفظ بأحدث 3 نسخ.',
  },
}

export function fill(template: string, n: number, locale: SafetyLocale): string {
  return template.replace('{n}', formatCount(locale, n))
}

/** Words for the safety copies screen. Local to the screen so no shared catalog file changes. */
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
    refusalNeedsUndo: 'Type UNDO in the box to confirm. Nothing was replaced.',
    refusalUnknown: 'That is not one of the copies kept here. Reload the page to see the list.',
    refusalGone: 'That copy is no longer here. Reload the page to see what is left.',
    refusalRefused: 'The copy was not put back. Your current data is unchanged.',
    keep: 'The newest {n} copies are kept.',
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
    refusalNeedsUndo: 'اكتب UNDO في الحقل للتأكيد. لم يُستبدل شيء.',
    refusalUnknown: 'هذه ليست إحدى النسخ المحفوظة هنا. أعد تحميل الصفحة لترى القائمة.',
    refusalGone: 'هذه النسخة لم تعد هنا. أعد تحميل الصفحة لترى ما تبقّى.',
    refusalRefused: 'لم تُعَد النسخة. بياناتك الحالية كما هي.',
    keep: 'نحتفظ بأحدث {n} من النسخ.',
  },
}

/**
 * Writes one number into a template. The caller passes the app's number formatter so the digits
 * follow the member's numerals preference; left out, the number is written as it always was.
 */
export function fill(
  template: string,
  n: number,
  format: (value: number) => string = String,
): string {
  return template.replace('{n}', format(n))
}

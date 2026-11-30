/**
 * Message keys owned by L8 platform, mobile, accessibility, Arabic exams, observability (spec 16, 22, 24, 25). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'idle.title': 'Away for {minutes} min',
  'idle.intro': 'You were away from {task}. What happened?',
  'idle.keep': 'Keep tracking - I was working on it',
  'idle.break': 'It was a break - log nothing extra',
  'idle.discard': 'Discard {minutes} min of dead time',
  'idle.later': 'Decide later',
  'idle.unknownGap':
    'The clock looked odd, so no idle time was counted. Your tracked time is unchanged.',
  'idle.maxFocus': 'Idle detection is paused during a Max Focus session.',
  'update.fail.verification':
    'The update did not pass its safety check, so it was not installed. Your current version is untouched. Try again.',
  'update.fail.downgrade':
    'That package is older than the version you have, so it was not installed.',
  'update.fail.network': 'The update could not be downloaded. Check your connection and try again.',
  'update.fail.other':
    'The update could not be installed. Your current version is untouched. Try again.',
  'counter.undo': 'Undo the last tap on {label}',
  'counter.saveFailed': 'That did not save. Try again.',
  'counter.skippedOne': '1 entry was skipped in the totals because the data looked wrong.',
  'counter.skippedMany':
    '{count} entries were skipped in the totals because the data looked wrong.',
}

export const ar: Record<string, string> = {
  'idle.title': 'كنت بعيدا {minutes} دقيقة',
  'idle.intro': 'كنت بعيدا عن {task}. ماذا حدث؟',
  'idle.keep': 'تابع التتبع - كنت أعمل عليها',
  'idle.break': 'كانت استراحة - لا تسجل وقتا إضافيا',
  'idle.discard': 'احذف {minutes} دقيقة من الوقت الضائع',
  'idle.later': 'قرر لاحقا',
  'idle.unknownGap': 'بدت الساعة غير منتظمة، لذلك لم يُحتسب وقت خمول. وقتك المتتبع لم يتغير.',
  'idle.maxFocus': 'كشف الخمول متوقف أثناء جلسة التركيز الأقصى.',
  'update.fail.verification':
    'لم يجتز التحديث فحص الأمان، لذلك لم يُثبَّت. نسختك الحالية سليمة. حاول مرة أخرى.',
  'update.fail.downgrade': 'هذه الحزمة أقدم من النسخة التي لديك، لذلك لم تُثبَّت.',
  'update.fail.network': 'تعذر تنزيل التحديث. تحقق من اتصالك وحاول مرة أخرى.',
  'update.fail.other': 'تعذر تثبيت التحديث. نسختك الحالية سليمة. حاول مرة أخرى.',
  'counter.undo': 'تراجع عن آخر نقرة على {label}',
  'counter.saveFailed': 'لم يُحفظ ذلك. حاول مرة أخرى.',
  'counter.skippedOne': 'تم تخطي إدخال واحد في المجاميع لأن البيانات بدت خاطئة.',
  'counter.skippedMany': 'تم تخطي {count} إدخالات في المجاميع لأن البيانات بدت خاطئة.',
}

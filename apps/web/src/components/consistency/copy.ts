/**
 * Copy for the consistency screen (PLN-242).
 *
 * These keys live here rather than in a lane catalog because
 * `packages/core/src/i18n/catalogs/lanes/index.ts` is changed by dozens of open
 * PRs and this slice must not add a conflict to it. `createTranslator` takes a
 * catalog map, so the real translator (locale chain, direction, plurals) still
 * does the work. Moving the block into a lane catalog is a one-file change once
 * that index is free.
 *
 * Arabic here is MSA, matching the register the shipped catalog already uses
 * (MSA markers dominate it heavily over Egyptian ones), not a dialect default.
 */
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'

export const CONSISTENCY_COPY: Record<string, Record<string, string>> = {
  en: {
    'consistency.title': 'Consistency',
    'consistency.subtitle': 'Every day your streak counted, and every day something covered it.',
    'consistency.current': '{n, plural, one {day streak} other {days streak}}',
    'consistency.best': 'best',
    'consistency.freezes': 'freezes left',
    'consistency.amulet': 'weekend amulet',
    'consistency.amuletOn': 'active',
    'consistency.amuletOff': 'not held',
    'consistency.whatCounts':
      'A day counts with one review, one focus session or one habit logged. Nothing else is counted, and a day with nothing recorded is never counted.',
    'consistency.standing.counted':
      'Today is counted. {n, plural, one {{digits} day in a row} other {{digits} days in a row}}.',
    'consistency.standing.open': 'Nothing recorded today yet. The streak is still alive.',
    'consistency.standing.empty': 'No streak yet. Today can start one.',
    'consistency.standing.paused':
      'Paused until {date}. A paused day adds nothing and breaks nothing.',
    'consistency.standing.protectedFreeze':
      'A freeze is holding the streak through {date}. That day had no activity.',
    'consistency.standing.protectedAmulet':
      'The weekend amulet is holding the streak through {date}.',
    'consistency.standing.broken': 'The streak broke on {date}.',
    'consistency.reconcile.agrees': 'Your streak of {recorded} matches the days recorded here.',
    'consistency.reconcile.recordAhead':
      'Your streak says {recorded}, but only {history, plural, one {{historyDigits} day of activity is} other {{historyDigits} days of activity are}} recorded in this window. These are the days this view can show.',
    'consistency.reconcile.historyAhead':
      'The days here add up to {history, plural, one {{historyDigits} day} other {{historyDigits} days}}, but your streak says {recorded}. Today may not have reached the streak yet.',
    'consistency.reconcile.title': 'The number and the days do not agree',
    'consistency.window':
      'Last {days, plural, one {{digits} day} other {{digits} days}}, {from} to {to}',
    'consistency.source.reviews': 'Reviews',
    'consistency.source.focus': 'Focus sessions',
    'consistency.source.habits': 'Habits',
    'consistency.source.days': '{n, plural, one {{digits} day} other {{digits} days}}',
    'consistency.counts.title': 'This window',
    'consistency.mark.counted': 'counted',
    'consistency.mark.frozen': 'freeze covered',
    'consistency.mark.amulet': 'amulet covered',
    'consistency.mark.paused': 'paused',
    'consistency.mark.rest': 'rest day',
    'consistency.mark.open': 'today, open',
    'consistency.mark.missed': 'missed',
    'consistency.table.date': 'Day',
    'consistency.table.weekday': 'Weekday',
    'consistency.table.mark': 'What happened',
    'consistency.table.open': 'Read these days as a list',
    'consistency.legend': 'Legend',
    'consistency.cell': '{date}: {mark}',
    'consistency.empty.title': 'Nothing recorded in this window',
    'consistency.empty.body':
      'A day starts counting with one review, one focus session or one habit. The calendar fills in from there.',
    'consistency.error': "Couldn't load your consistency",
    'consistency.retry': 'Try again',
    'consistency.loading': 'Loading consistency',
    'consistency.weekday.1': 'Mon',
    'consistency.weekday.2': 'Tue',
    'consistency.weekday.3': 'Wed',
    'consistency.weekday.4': 'Thu',
    'consistency.weekday.5': 'Fri',
    'consistency.weekday.6': 'Sat',
    'consistency.weekday.7': 'Sun',
    'consistency.month': '{month}',
  },
  ar: {
    'consistency.title': 'الانتظام',
    'consistency.subtitle': 'كل يوم حسبته سلسلتك، وكل يوم غطّاه شيء آخر.',
    'consistency.current':
      '{n, plural, zero {يوم متتابع} one {يوم متتابع} two {يومان متتابعان} few {أيام متتابعة} many {يومًا متتابعًا} other {يوم متتابع}}',
    'consistency.best': 'الأفضل',
    'consistency.freezes': 'تجميدات متبقية',
    'consistency.amulet': 'تميمة نهاية الأسبوع',
    'consistency.amuletOn': 'مفعّلة',
    'consistency.amuletOff': 'غير موجودة',
    'consistency.whatCounts':
      'يُحسب اليوم بمراجعة واحدة أو جلسة تركيز واحدة أو عادة مسجّلة. لا شيء غير ذلك يُحسب، واليوم الذي لا تسجيل فيه لا يُحسب أبدًا.',
    'consistency.standing.counted':
      'اليوم محسوب. {n, plural, zero {لا أيام متتابعة} one {يوم واحد متتابع} two {يومان متتابعان} few {{digits} أيام متتابعة} many {{digits} يومًا متتابعًا} other {{digits} يوم متتابع}}.',
    'consistency.standing.open': 'لا تسجيل اليوم بعد. السلسلة ما زالت قائمة.',
    'consistency.standing.empty': 'لا سلسلة بعد. اليوم يمكن أن يبدأ واحدة.',
    'consistency.standing.paused': 'موقوفة حتى {date}. اليوم الموقوف لا يضيف ولا يقطع.',
    'consistency.standing.protectedFreeze': 'تجميد يحمل السلسلة عبر {date}. ذلك اليوم بلا نشاط.',
    'consistency.standing.protectedAmulet': 'تميمة نهاية الأسبوع تحمل السلسلة عبر {date}.',
    'consistency.standing.broken': 'انقطعت السلسلة في {date}.',
    'consistency.reconcile.agrees': 'سلسلتك ({recorded}) تطابق الأيام المسجّلة هنا.',
    'consistency.reconcile.recordAhead':
      'سلسلتك تقول {recorded}، لكن المسجّل هنا {history, plural, zero {لا أيام} one {يوم واحد} two {يومان} few {{historyDigits} أيام} many {{historyDigits} يومًا} other {{historyDigits} يوم}} فقط. هذه هي الأيام التي تعرضها هذه الشاشة.',
    'consistency.reconcile.historyAhead':
      'الأيام هنا مجموعها {history, plural, zero {لا أيام} one {يوم واحد} two {يومان} few {{historyDigits} أيام} many {{historyDigits} يومًا} other {{historyDigits} يوم}}، لكن سلسلتك تقول {recorded}. قد يكون نشاط اليوم لم يصل إلى السلسلة بعد.',
    'consistency.reconcile.title': 'الرقم والأيام لا يتفقان',
    'consistency.window':
      'آخر {days, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {{digits} أيام} many {{digits} يومًا} other {{digits} يوم}}، من {from} إلى {to}',
    'consistency.source.reviews': 'المراجعات',
    'consistency.source.focus': 'جلسات التركيز',
    'consistency.source.habits': 'العادات',
    'consistency.source.days':
      '{n, plural, zero {لا أيام} one {يوم واحد} two {يومان} few {{digits} أيام} many {{digits} يومًا} other {{digits} يوم}}',
    'consistency.counts.title': 'هذه الفترة',
    'consistency.mark.counted': 'محسوب',
    'consistency.mark.frozen': 'غطّاه تجميد',
    'consistency.mark.amulet': 'غطّته التميمة',
    'consistency.mark.paused': 'موقوف',
    'consistency.mark.rest': 'يوم راحة',
    'consistency.mark.open': 'اليوم، مفتوح',
    'consistency.mark.missed': 'فائت',
    'consistency.table.date': 'اليوم',
    'consistency.table.weekday': 'يوم الأسبوع',
    'consistency.table.mark': 'ما حدث',
    'consistency.table.open': 'اقرأ هذه الأيام كقائمة',
    'consistency.legend': 'الدليل',
    'consistency.cell': '{date}: {mark}',
    'consistency.empty.title': 'لا تسجيل في هذه الفترة',
    'consistency.empty.body':
      'يبدأ اليوم بالاحتساب بمراجعة واحدة أو جلسة تركيز واحدة أو عادة. يمتلئ التقويم من هناك.',
    'consistency.error': 'تعذّر تحميل بيانات الانتظام',
    'consistency.retry': 'حاول مرة أخرى',
    'consistency.loading': 'جارٍ تحميل الانتظام',
    'consistency.weekday.1': 'اثن',
    'consistency.weekday.2': 'ثلا',
    'consistency.weekday.3': 'أرب',
    'consistency.weekday.4': 'خمي',
    'consistency.weekday.5': 'جمع',
    'consistency.weekday.6': 'سبت',
    'consistency.weekday.7': 'أحد',
    'consistency.month': '{month}',
  },
}

export type ConsistencyCopy = ReturnType<typeof translator>

function translator(locale: string) {
  return createTranslator(locale, CONSISTENCY_COPY)
}

/** The screen's translator. `locale` overrides the stored setting (render tests). */
export function useConsistencyCopy(locale?: string) {
  const stored = useStoredSetting<string>('language.locale')
  return translator(locale ?? stored)
}

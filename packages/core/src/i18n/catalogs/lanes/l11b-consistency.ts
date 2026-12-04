/**
 * Message keys for the consistency screen (PLN-242), moved out of the screen's own copy module so
 * every string resolves from the catalog. Both locales live here and nowhere else: no other lane
 * edits this file, so parallel PRs never conflict on the catalog. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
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
}

export const ar: Record<string, string> = {
  'consistency.title': 'الانتظام',
  'consistency.subtitle': 'كل يوم حسبته سلسلتك، وكل يوم غطّاه شيء آخر.',
  'consistency.current':
    '{n, plural, zero {يوم متتابع} one {يوم متتابع} two {يومان متتابعان} few {أيام متتابعة} many {يومًا متتابعًا} other {يوم متتابع}}',
  'consistency.best': 'الأفضل',
  'consistency.freezes': 'تجميدات متبقية',
  'consistency.amulet': 'تميمة نهاية الأسبوع',
  'consistency.amuletOn': 'مفعّلة',
  'consistency.amuletOff': 'غير مفعّلة',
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
    'يبدأ احتساب اليوم بمراجعة واحدة أو جلسة تركيز واحدة أو عادة. يمتلئ التقويم من هناك.',
  'consistency.error': 'تعذّر تحميل بيانات الانتظام',
  'consistency.retry': 'حاول مرة أخرى',
  'consistency.loading': 'جارٍ تحميل الانتظام',
  'consistency.weekday.1': 'الاثنين',
  'consistency.weekday.2': 'الثلاثاء',
  'consistency.weekday.3': 'الأربعاء',
  'consistency.weekday.4': 'الخميس',
  'consistency.weekday.5': 'الجمعة',
  'consistency.weekday.6': 'السبت',
  'consistency.weekday.7': 'الأحد',
  'consistency.month': '{month}',
}

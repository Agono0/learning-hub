/**
 * Message keys owned by L10b inbox, journal, quotes, agenda, notifications, site blocking, insights (spec 32 to 38). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'notifications.title': 'Needs attention',
  'notifications.label': 'Notifications',
  'notifications.label.count': 'Notifications ({n} need attention)',
  'notifications.reminders.on': 'Reminders: on',
  'notifications.reminders.off': 'Reminders: off',
  'notifications.quiet': 'Nothing needs attention. All quiet.',
  'notifications.loading': 'Loading...',
  'notifications.error': 'Could not load notifications.',
  'notifications.retry': 'Try again',
  'notifications.dismiss': 'Dismiss',
  'notifications.dismissed.show': 'Show dismissed ({n})',
  'notifications.exam.today': 'exam is today',
  'notifications.exam.inDays': '{n, plural, one {in # day} other {in # days}}',
  'notifications.due.title': '{n, plural, one {# card due} other {# cards due}}',
  'notifications.due.detail': 'reviews keep the forgetting curve at bay',
  'notifications.streak.title': '{n}-day streak at risk',
  'notifications.streak.detail': 'one review today keeps it alive',
  'notifications.lesson.title': 'Unfinished: {title}',
  'notifications.lesson.detail': 'pick up where you left off',
}

export const ar: Record<string, string> = {
  'notifications.title': 'يحتاج انتباهك',
  'notifications.label': 'الإشعارات',
  'notifications.label.count': 'الإشعارات ({n} تحتاج انتباهك)',
  'notifications.reminders.on': 'التذكيرات: مفعّلة',
  'notifications.reminders.off': 'التذكيرات: متوقفة',
  'notifications.quiet': 'لا شيء يحتاج انتباهك. كل شيء هادئ.',
  'notifications.loading': 'جارٍ التحميل...',
  'notifications.error': 'تعذّر تحميل الإشعارات.',
  'notifications.retry': 'حاول مرة أخرى',
  'notifications.dismiss': 'إخفاء',
  'notifications.dismissed.show': 'إظهار المخفية ({n})',
  'notifications.exam.today': 'الامتحان اليوم',
  'notifications.exam.inDays':
    '{n, plural, zero {خلال # يوم} one {خلال يوم} two {خلال يومين} few {خلال # أيام} many {خلال # يومًا} other {خلال # يوم}}',
  'notifications.due.title':
    '{n, plural, zero {لا بطاقات مستحقة} one {بطاقة واحدة مستحقة} two {بطاقتان مستحقتان} few {# بطاقات مستحقة} many {# بطاقة مستحقة} other {# بطاقة مستحقة}}',
  'notifications.due.detail': 'المراجعة تحفظ ما تعلمته من النسيان',
  'notifications.streak.title': 'سلسلة {n} يومًا معرّضة للانقطاع',
  'notifications.streak.detail': 'مراجعة واحدة اليوم تحافظ عليها',
  'notifications.lesson.title': 'غير مكتمل: {title}',
  'notifications.lesson.detail': 'أكمل من حيث توقفت',
}

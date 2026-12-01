/**
 * Message keys owned by lane A7 (spec 12 history and versions, settings surface). Add this lane's
 * keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'history.retention.title': 'Page history',
  'history.retention.hint':
    'How long versions of a page are kept. A version you pinned is never removed.',
  'history.retention.loading': 'Reading the history limits...',
  'history.retention.failed': 'The history limits could not be read.',
  'history.retention.usage': 'History now takes {bytes} in {count} versions.',
  'history.retention.days': 'Keep {count} days',
  'history.retention.forever': 'Keep forever',
  'history.retention.cost': '{bytes} kept, {count} versions',
  'history.retention.max-versions': 'Versions kept per page',
  'history.retention.last-purge':
    'Last cleanup removed {count} versions and freed {bytes}, {date}.',
  'history.retention.save': 'Save history limits',
  'history.retention.saved': 'History limits saved.',
  'history.retention.saved-freed': 'History limits saved: {count} versions removed, {bytes} freed.',
  'history.retention.confirm-title': 'This deletes saved versions',
  'history.retention.confirm-body':
    'This deletes {count} saved versions and frees {bytes}. Continue?',
  'history.retention.confirm-yes': 'Yes, delete them',
  'history.retention.confirm-no': 'Cancel',
}

export const ar: Record<string, string> = {
  'history.retention.title': 'سجل الصفحة',
  'history.retention.hint': 'مدة الاحتفاظ بإصدارات الصفحة. الإصدار المثبّت لا يُحذف أبدًا.',
  'history.retention.loading': 'جارٍ قراءة حدود السجل...',
  'history.retention.failed': 'تعذّرت قراءة حدود السجل.',
  'history.retention.usage': 'السجل الآن يشغل {bytes} في {count} إصدارًا.',
  'history.retention.days': 'احتفظ لمدة {count} يومًا',
  'history.retention.forever': 'احتفظ دائمًا',
  'history.retention.cost': 'يُحتفظ بـ{bytes}، {count} إصدارًا',
  'history.retention.max-versions': 'عدد الإصدارات المحفوظة لكل صفحة',
  'history.retention.last-purge': 'آخر تنظيف أزال {count} إصدارًا وحرّر {bytes}، {date}.',
  'history.retention.save': 'احفظ حدود السجل',
  'history.retention.saved': 'حُفظت حدود السجل.',
  'history.retention.saved-freed': 'حُفظت حدود السجل: أُزيل {count} إصدارًا وحُرّر {bytes}.',
  'history.retention.confirm-title': 'هذا يحذف إصدارات محفوظة',
  'history.retention.confirm-body':
    'سيحذف هذا {count} إصدارًا محفوظًا ويحرّر {bytes}. هل تريد المتابعة؟',
  'history.retention.confirm-yes': 'نعم، احذفها',
  'history.retention.confirm-no': 'إلغاء',
}

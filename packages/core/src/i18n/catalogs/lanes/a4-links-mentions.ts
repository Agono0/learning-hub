/**
 * Message keys owned by lane A4 (spec 05 KNW-311, unlinked mentions). Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes).
 */
export const en: Record<string, string> = {
  'links.mentions.heading': 'Unlinked mentions',
  'links.mentions.empty': 'No other page names this one without linking.',
  'links.mentions.linkIt': 'Link it',
  'links.mentions.linkItLabel': 'Link {match} in {page}',
  'links.mentions.linkAll': 'Link all {count}',
  'links.mentions.linkAllLabel': 'Link all {count} mentions to {title}',
  'links.mentions.confirmTitle': 'Link all {count} mentions to {title}?',
  'links.mentions.confirmBody':
    'Each one becomes a link in its own page, and the whole list is one undo step.',
  'links.mentions.cancel': 'Cancel',
  'links.mentions.ignore': 'Ignore',
  'links.mentions.ignoreLabel': 'Ignore {match} in {page}',
  'links.mentions.ignoreTitle': 'Ignore this title here',
  'links.mentions.ignoreTitleLabel': 'Ignore every mention of {title} on this page',
  'links.mentions.result': '{linked} linked, {skipped} skipped',
  'links.mentions.resultWithIgnored': '{linked} linked, {skipped} skipped, {ignored} ignored',
  'links.mentions.skip.locked': 'that page is locked',
  'links.mentions.skip.stale': 'the text changed',
  'links.mentions.skip.read_only_snapshot': 'imported notes are read-only',
  'links.mentions.failed':
    'That text could not be linked. It may have changed or the page is locked.',
}
export const ar: Record<string, string> = {
  'links.mentions.heading': 'إشارات غير مرتبطة',
  'links.mentions.empty': 'لا توجد صفحة أخرى تذكر هذه الصفحة دون ربط.',
  'links.mentions.linkIt': 'اربطها',
  'links.mentions.linkItLabel': 'اربط {match} في {page}',
  'links.mentions.linkAll': 'اربط الكل ({count})',
  'links.mentions.linkAllLabel': 'اربط كل الإشارات ({count}) بالصفحة {title}',
  'links.mentions.confirmTitle': 'اربط كل الإشارات ({count}) بالصفحة {title}؟',
  'links.mentions.confirmBody': 'تصبح كل إشارة رابطًا في صفحتها، والقائمة كلها خطوة تراجع واحدة.',
  'links.mentions.cancel': 'إلغاء',
  'links.mentions.ignore': 'تجاهل',
  'links.mentions.ignoreLabel': 'تجاهل {match} في {page}',
  'links.mentions.ignoreTitle': 'تجاهل هذا العنوان هنا',
  'links.mentions.ignoreTitleLabel': 'تجاهل كل إشارة إلى {title} في هذه الصفحة',
  'links.mentions.result': 'تم ربط {linked} وتخطي {skipped}',
  'links.mentions.resultWithIgnored': 'تم ربط {linked} وتخطي {skipped} وتجاهل {ignored}',
  'links.mentions.skip.locked': 'الصفحة مقفلة',
  'links.mentions.skip.stale': 'تغيّر النص',
  'links.mentions.skip.read_only_snapshot': 'الملاحظات المستوردة للقراءة فقط',
  'links.mentions.failed': 'تعذر ربط هذا النص. ربما تغيّر أو أن الصفحة مقفلة.',
}

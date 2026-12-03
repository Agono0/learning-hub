/**
 * Message keys for navigation history, the recent and pinned list and deep link notices (spec
 * 16.29 PAL-003, PAL-005, PAL-007). Keys are unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'nav.history.back': 'Back',
  'nav.history.forward': 'Forward',
  'nav.recent.title': 'Recent and pinned',
  'nav.recent.pinned': 'Pinned',
  'nav.recent.recent': 'Recently opened',
  'nav.recent.empty': 'Places you open will show up here.',
  'nav.recent.pin': 'Pin {title}',
  'nav.recent.unpin': 'Unpin {title}',
  'nav.recent.remove': 'Remove {title} from this list',
  'nav.recent.removeNote': 'Removing only clears it from this list. Nothing is deleted.',
  'nav.recent.copyLink': 'Copy link to {title}',
  'nav.recent.copied': 'Link copied',
  'nav.recent.full': 'You can pin up to {max} items. Unpin one first.',
  'nav.recent.item': '{kind} {id}',
  'nav.link.notFound': 'That item is not here any more, or the link is wrong. Try a search.',
  'nav.link.noAccess': 'You may not have access to that item.',
  'nav.link.kind.page': 'Page',
  'nav.link.kind.course': 'Course',
  'nav.link.kind.lesson': 'Lesson',
  'nav.link.kind.bank': 'Question bank',
}

export const ar: Record<string, string> = {
  'nav.history.back': 'رجوع',
  'nav.history.forward': 'تقدّم',
  'nav.recent.title': 'الأخيرة والمثبّتة',
  'nav.recent.pinned': 'المثبّتة',
  'nav.recent.recent': 'فُتحت مؤخرًا',
  'nav.recent.empty': 'الأماكن التي تفتحها ستظهر هنا.',
  'nav.recent.pin': 'تثبيت {title}',
  'nav.recent.unpin': 'إلغاء تثبيت {title}',
  'nav.recent.remove': 'إزالة {title} من هذه القائمة',
  'nav.recent.removeNote': 'الإزالة تمسحه من هذه القائمة فقط. لا يُحذف أي شيء.',
  'nav.recent.copyLink': 'نسخ رابط {title}',
  'nav.recent.copied': 'تم نسخ الرابط',
  'nav.recent.full': 'يمكنك تثبيت {max} عنصرًا كحد أقصى. ألغِ تثبيت عنصر أولًا.',
  'nav.recent.item': '{kind} {id}',
  'nav.link.notFound': 'هذا العنصر لم يعد موجودًا أو أن الرابط خاطئ. جرّب البحث.',
  'nav.link.noAccess': 'قد لا تملك صلاحية الوصول إلى هذا العنصر.',
  'nav.link.kind.page': 'صفحة',
  'nav.link.kind.course': 'مقرر',
  'nav.link.kind.lesson': 'درس',
  'nav.link.kind.bank': 'بنك أسئلة',
}

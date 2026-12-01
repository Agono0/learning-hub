/**
 * Message keys owned by L4 collaboration, history, sync, local sync (spec 09, 12, 26). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'deletions.title': 'Deletion log',
  'deletions.subtitle': 'Everything deleted in the last 30 days, with what can still be restored.',
  'deletions.search.label': 'Search the log',
  'deletions.search.placeholder': 'Search by title...',
  'deletions.search.action': 'Search',
  'deletions.export': 'Export CSV',
  'deletions.empty.title': 'Nothing deleted',
  'deletions.empty.body': 'Deletions from the last 30 days will appear here.',
  'deletions.empty.search': 'No deletion matches that search.',
  'deletions.error.title': 'Deletion log unavailable',
  'deletions.error.body': 'The deletion log could not be loaded. Try again.',
  'deletions.permanent': 'Deleted permanently',
  'deletions.restorable': 'Restorable',
  'deletions.type.page': 'Page',
  'deletions.type.deck': 'Deck',
  'deletions.type.note': 'Note',
  'deletions.type.canvas': 'Canvas',
}

export const ar: Record<string, string> = {
  'deletions.title': 'سجل الحذف',
  'deletions.subtitle': 'كل ما حُذف خلال الثلاثين يومًا الماضية، مع ما يمكن استعادته.',
  'deletions.search.label': 'ابحث في السجل',
  'deletions.search.placeholder': 'ابحث بالعنوان...',
  'deletions.search.action': 'بحث',
  'deletions.export': 'تصدير CSV',
  'deletions.empty.title': 'لا شيء محذوف',
  'deletions.empty.body': 'ستظهر هنا العناصر المحذوفة خلال الثلاثين يومًا الماضية.',
  'deletions.empty.search': 'لا يوجد حذف يطابق هذا البحث.',
  'deletions.error.title': 'سجل الحذف غير متاح',
  'deletions.error.body': 'تعذّر تحميل سجل الحذف. حاول مرة أخرى.',
  'deletions.permanent': 'حُذف نهائيًا',
  'deletions.restorable': 'قابل للاستعادة',
  'deletions.type.page': 'صفحة',
  'deletions.type.deck': 'مجموعة',
  'deletions.type.note': 'ملاحظة',
  'deletions.type.canvas': 'لوحة',
}

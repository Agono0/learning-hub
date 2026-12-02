/**
 * Message keys owned by lane L4c for the result row and its toolbar (spec 09 COL-430 to COL-434).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.search.row.copy': 'Copy snippet',
  'collab.search.row.share': 'Share',
  'collab.search.toolbar.rows': 'Rows: {count}',
  'collab.search.toolbar.format': 'Format',
  'collab.search.results.none': 'No results.',
  'collab.search.results.stale':
    'The index is behind the pages it covers, so some results may be missing. Rebuild it from Settings, or run a search again in a moment.',
}

export const ar: Record<string, string> = {
  'collab.search.row.copy': 'انسخ المقتطف',
  'collab.search.row.share': 'شارك',
  'collab.search.toolbar.rows': 'عدد الصفوف: {count}',
  'collab.search.toolbar.format': 'الصيغة',
  'collab.search.results.none': 'لا نتائج.',
  'collab.search.results.stale':
    'الفهرس متأخر عن الصفحات التي يغطيها، لذا قد تكون بعض النتائج ناقصة. أعد بناءه من الإعدادات، أو ابحث مرة أخرى بعد قليل.',
}

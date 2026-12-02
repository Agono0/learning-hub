/**
 * Message keys owned by lane 6y for the document shelf (spec 18.66 SHL-001 to SHL-007).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6y.shelf.results': '{count} results',
  'l6y.shelf.progress': '{percent}% read',
  'l6y.shelf.deleteWarning':
    'Remove {count} documents ({bytes} bytes)? {annotations} notes are kept for 30 days.',
  'l6y.shelf.duplicates': '{count} copies of the same file, {annotations} notes between them.',
  'l6y.shelf.unknownAuthor': 'Unknown author',
  'l6y.shelf.noMatches': 'No matches for {query}',
}

export const ar: Record<string, string> = {
  'l6y.shelf.results': '{count} نتيجة',
  'l6y.shelf.progress': 'تمت قراءة {percent}%',
  'l6y.shelf.deleteWarning':
    'إزالة {count} مستندات ({bytes} بايت)؟ تُحفظ {annotations} ملاحظة لمدة ٣٠ يومًا.',
  'l6y.shelf.duplicates': '{count} نسخ من الملف نفسه، و{annotations} ملاحظة بينها.',
  'l6y.shelf.unknownAuthor': 'مؤلف غير معروف',
  'l6y.shelf.noMatches': 'لا نتائج لـ {query}',
}

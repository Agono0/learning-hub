/**
 * Lane A18: quote and excerpt tools (spec area 44, QTA-001 to QTA-008).
 */
export const en: Record<string, string> = {
  'quotes.comment.label': 'Your note: {text}',
  'quotes.length.long':
    '{words} words is longer than the {limit} word guide for quoting. A shorter excerpt is easier to read and to share.',
  'quotes.search.empty': 'No quote matches this search.',
  'quotes.stale.changed':
    'The source text has changed since this was quoted. The words you saved are kept.',
  'quotes.stale.moved': 'The source text moved. Re-anchor it to follow the new place.',
  'quotes.stale.missing': 'This text is no longer in the source.',
  'quotes.collection.title': 'Collection',
  'quotes.collection.count': '{count, plural, one {# quote} other {# quotes}}',
  'quotes.export.from': 'From {source}',
  'quotes.export.tags': 'Tags',
}

export const ar: Record<string, string> = {
  'quotes.comment.label': 'ملاحظتك: {text}',
  'quotes.length.long':
    '{words} كلمة أطول من الدليل البالغ {limit} كلمة للاقتباس. المقتطف الأقصر أسهل قراءة ومشاركة.',
  'quotes.search.empty': 'لا يوجد اقتباس يطابق هذا البحث.',
  'quotes.stale.changed': 'تغيّر نص المصدر منذ هذا الاقتباس. الكلمات التي حفظتها باقية.',
  'quotes.stale.moved': 'انتقل نص المصدر. أعد تثبيت الاقتباس ليتبع موضعه الجديد.',
  'quotes.stale.missing': 'هذا النص لم يعد في المصدر.',
  'quotes.collection.title': 'مجموعة',
  'quotes.collection.count':
    '{count, plural, zero {لا اقتباسات} one {اقتباس واحد} two {اقتباسان} few {# اقتباسات} many {# اقتباسًا} other {# اقتباس}}',
  'quotes.export.from': 'من {source}',
  'quotes.export.tags': 'وسوم',
}

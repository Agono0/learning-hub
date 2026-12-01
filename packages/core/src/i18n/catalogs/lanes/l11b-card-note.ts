/**
 * Message keys owned by lane 11b for a personal note on a card (spec 10.47, PNT-001 to PNT-003). Add
 * this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so parallel
 * PRs never conflict on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l11b.note.title': 'My note',
  'l11b.note.hint':
    'A private note on this card. It never shows during the question, never counts towards grading, and never travels with a share.',
  'l11b.note.field': 'Your note',
  'l11b.note.placeholder': 'Something to remember about this card',
  'l11b.note.save': 'Save note',
  'l11b.note.saved': 'Note saved',
  'l11b.note.clear': 'Remove note',
  'l11b.note.cleared': 'Note removed',
  'l11b.note.show': 'Show my note',
  'l11b.note.hide': 'Hide my note',
  'l11b.note.mark': 'Has a note',
  'l11b.note.afterAnswer': 'Your note, after you answer',
  'l11b.note.left':
    '{count, plural, =0 {No characters left} one {# character left} other {# characters left}}',
  'l11b.note.tooLong': 'A note holds up to {max} characters. Keep the rest in the card.',
  'l11b.note.search': 'Search my notes too',
  'l11b.note.searchHint':
    'Off by default. When it is on, note hits are marked apart from the card text so the two never blur.',
  'l11b.note.err.save': 'The note was not saved. Try again.',
  'l11b.note.err.load': 'The note could not be loaded.',
}

export const ar: Record<string, string> = {
  'l11b.note.title': 'ملاحظتي',
  'l11b.note.hint':
    'ملاحظة خاصة على هذه البطاقة. لا تظهر أثناء السؤال، ولا تدخل في التقييم، ولا تنتقل مع أي مشاركة.',
  'l11b.note.field': 'ملاحظتك',
  'l11b.note.placeholder': 'شيء تتذكّره عن هذه البطاقة',
  'l11b.note.save': 'احفظ الملاحظة',
  'l11b.note.saved': 'حُفظت الملاحظة',
  'l11b.note.clear': 'احذف الملاحظة',
  'l11b.note.cleared': 'حُذفت الملاحظة',
  'l11b.note.show': 'أظهر ملاحظتي',
  'l11b.note.hide': 'أخفِ ملاحظتي',
  'l11b.note.mark': 'تحمل ملاحظة',
  'l11b.note.afterAnswer': 'ملاحظتك، بعد الإجابة',
  'l11b.note.left':
    '{count, plural, zero {لا حروف متبقية} one {بقي حرف واحد} two {بقي حرفان} few {بقيت # حروف} many {بقي # حرفًا} other {بقي # حرف}}',
  'l11b.note.tooLong': 'الملاحظة تحمل حتى {max} حرفًا. ضع الباقي في البطاقة.',
  'l11b.note.search': 'ابحث في ملاحظاتي أيضًا',
  'l11b.note.searchHint':
    'مغلق افتراضيًا. عند تشغيله تُميَّز نتائج الملاحظات عن نص البطاقة حتى لا يختلط الأمران.',
  'l11b.note.err.save': 'لم تُحفظ الملاحظة. حاول مرة أخرى.',
  'l11b.note.err.load': 'تعذّر تحميل الملاحظة.',
}

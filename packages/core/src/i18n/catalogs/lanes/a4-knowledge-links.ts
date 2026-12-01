/**
 * Message keys owned by lane A4 (spec 05 linking and knowledge graph): the resurface card and the
 * link hover preview. Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * Arabic is written as Arabic, not transliterated, and every label is a full phrase so a mirroring
 * layout has something to mirror.
 */
export const en: Record<string, string> = {
  'resurface.title': 'From your notes',
  'resurface.emptyPool': 'Nothing to resurface right now.',
  'resurface.action.open': 'Open',
  'resurface.action.later': 'Later',
  'resurface.action.never': 'Never again',
  'resurface.action.undo': 'Undo',
  'resurface.excluded': 'Excluded notes',
  'preview.state.missing': 'This note does not exist.',
  'preview.state.locked': 'This note is locked.',
  'preview.action.openInSplit': 'Open in split',
  'preview.action.copyLink': 'Copy link',
}

export const ar: Record<string, string> = {
  'resurface.title': 'من ملاحظاتك',
  'resurface.emptyPool': 'لا شيء لإعادة عرضه الآن.',
  'resurface.action.open': 'فتح',
  'resurface.action.later': 'لاحقًا',
  'resurface.action.never': 'أبدًا مرة أخرى',
  'resurface.action.undo': 'تراجع',
  'resurface.excluded': 'الملاحظات المستبعدة',
  'preview.state.missing': 'هذه الملاحظة غير موجودة.',
  'preview.state.locked': 'هذه الملاحظة مقفلة.',
  'preview.action.openInSplit': 'فتح في تقسيم',
  'preview.action.copyLink': 'نسخ الرابط',
}

/**
 * Message keys owned by lane A4 (spec 05 KNW-640 and KNW-641) for how a link reads and for the
 * states a broken or private target shows. Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'link.display.title': 'Note title',
  'link.display.alias': 'Alias',
  'link.display.custom': 'Custom text',
  'link.display.card': 'Card',
  'link.state.missing': 'Broken link',
  'link.state.private': 'Private note',
  'link.state.fix': 'Create this note',
}

export const ar: Record<string, string> = {
  'link.display.title': 'عنوان الملاحظة',
  'link.display.alias': 'اسم بديل',
  'link.display.custom': 'نص مخصص',
  'link.display.card': 'بطاقة',
  'link.state.missing': 'رابط معطوب',
  'link.state.private': 'ملاحظة خاصة',
  'link.state.fix': 'إنشاء هذه الملاحظة',
}

/**
 * Lane A18: the fragments library (spec area 65, FRG-001 to FRG-008). The keys
 * the core returns: the empty states, the delete dialog with its count, the
 * attribution line under an inserted excerpt, and the labels for the kinds.
 */
export const en: Record<string, string> = {
  'fragments.library.empty': 'No fragments yet.',
  'fragments.library.noMatches': 'No fragments match this search.',
  'fragments.library.count': '{count, plural, one {# fragment} other {# fragments}}',
  'fragments.insert.attribution': 'From {title} in {source}',
  'fragments.insert.attributionNoSource': 'From {title}',
  'fragments.delete.confirmUsed':
    '{count, plural, one {Used in # note. Delete it anyway?} other {Used in # notes. Delete it anyway?}}',
  'fragments.delete.done': 'Fragment deleted.',
  'fragments.delete.undo': 'Undo',
  'fragments.save.saved': 'Fragment saved.',
  'fragments.usage.title': 'Used in notes',
  'fragments.kind.text': 'Text',
  'fragments.kind.image': 'Image',
  'fragments.kind.ink': 'Ink',
  'fragments.formula.copy': 'Copy formula',
  'fragments.formula.spoken': 'Formula in words',
  'fragments.diagram.altRequired': 'Describe the diagram for screen readers',
}

export const ar: Record<string, string> = {
  'fragments.library.empty': 'لا توجد مقتطفات بعد.',
  'fragments.library.noMatches': 'لا يوجد مقتطف يطابق هذا البحث.',
  'fragments.library.count':
    '{count, plural, zero {لا مقتطفات} one {مقتطف واحد} two {مقتطفان} few {# مقتطفات} many {# مقتطفًا} other {# مقتطف}}',
  'fragments.insert.attribution': 'من {title} في {source}',
  'fragments.insert.attributionNoSource': 'من {title}',
  'fragments.delete.confirmUsed':
    '{count, plural, zero {غير مستخدم في أي ملاحظة. أتحذفه؟} one {مستخدم في ملاحظة واحدة. أتحذفه على أي حال؟} two {مستخدم في ملاحظتين. أتحذفه على أي حال؟} few {مستخدم في # ملاحظات. أتحذفه على أي حال؟} many {مستخدم في # ملاحظة. أتحذفه على أي حال؟} other {مستخدم في # ملاحظة. أتحذفه على أي حال؟}}',
  'fragments.delete.done': 'تم حذف المقتطف.',
  'fragments.delete.undo': 'تراجع',
  'fragments.save.saved': 'تم حفظ المقتطف.',
  'fragments.usage.title': 'مستخدم في الملاحظات',
  'fragments.kind.text': 'نص',
  'fragments.kind.image': 'صورة',
  'fragments.kind.ink': 'حبر',
  'fragments.formula.copy': 'نسخ المعادلة',
  'fragments.formula.spoken': 'المعادلة بالكلمات',
  'fragments.diagram.altRequired': 'صف الرسم لقارئات الشاشة',
}

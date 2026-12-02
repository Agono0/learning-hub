/**
 * Lane A18: the reader outline (spec area 48, OTL-001 to OTL-007). The empty
 * state, the guessed label, the note counts and the jump announcements.
 */
export const en: Record<string, string> = {
  'outline.empty': 'This document has no contents. Headings will show here if it has any.',
  'outline.guessed': 'These titles were guessed from the type sizes. Rename one to keep it.',
  'outline.truncated': 'Showing the first {count} entries.',
  'outline.pane.title': 'Contents',
  'outline.pane.expand': 'Open section',
  'outline.pane.collapse': 'Close section',
  'outline.search.empty': 'No section matches this search.',
  'outline.search.count': '{count, plural, one {# section} other {# sections}}',
  'outline.notes.count': '{count, plural, one {# note} other {# notes}}',
  'outline.notes.none': 'No notes in this section.',
  'outline.notes.title': 'Sections with notes',
  'outline.progress.label': '{percent} percent read',
  'outline.progress.hidden': 'Progress hidden',
  'outline.jump.next': 'Next section',
  'outline.jump.previous': 'Previous section',
  'outline.jump.start': 'Start of the document, {title}',
  'outline.jump.end': 'End of the document, {title}',
  'outline.jump.section': 'Section, {title}',
}

export const ar: Record<string, string> = {
  'outline.empty': 'لا يوجد فهرس لهذا المستند. ستظهر العناوين هنا إن كان فيه عناوين.',
  'outline.guessed': 'هذه العناوين مقدَّرة من أحجام الخط. أعد تسمية أي عنوان ليبقى.',
  'outline.truncated': 'يُعرض أول {count} عنصرًا.',
  'outline.pane.title': 'الفهرس',
  'outline.pane.expand': 'افتح القسم',
  'outline.pane.collapse': 'أغلق القسم',
  'outline.search.empty': 'لا يوجد قسم يطابق هذا البحث.',
  'outline.search.count':
    '{count, plural, zero {لا أقسام} one {قسم واحد} two {قسمان} few {# أقسام} many {# قسمًا} other {# قسم}}',
  'outline.notes.count':
    '{count, plural, zero {لا ملاحظات} one {ملاحظة واحدة} two {ملاحظتان} few {# ملاحظات} many {# ملاحظة} other {# ملاحظة}}',
  'outline.notes.none': 'لا ملاحظات في هذا القسم.',
  'outline.notes.title': 'أقسام فيها ملاحظات',
  'outline.progress.label': 'تمت قراءة {percent} بالمئة',
  'outline.progress.hidden': 'التقدّم مخفي',
  'outline.jump.next': 'القسم التالي',
  'outline.jump.previous': 'القسم السابق',
  'outline.jump.start': 'بداية المستند، {title}',
  'outline.jump.end': 'نهاية المستند، {title}',
  'outline.jump.section': 'قسم، {title}',
}

/**
 * Reading lists and sets (spec 18/50 RLE-001 to RLE-007). Own catalog file so the lane's strings do not share a tail
 * with every other lane's.
 */

export const en: Record<string, string> = {
  'l6.lists.progress': '{finished} of {counted} finished',
  'l6.lists.overdue': '{count} readings are past their day, the first from {dayKey}.',
  'l6.lists.reminder': 'Reading due {dayKey}',
  'l6.lists.reasonPinned': 'Pinned by you',
  'l6.lists.reasonDue': 'Due {dayKey}',
  'l6.lists.reasonOrder': 'Next in {listTitle}',
  'l6.lists.empty.list': 'Nothing in {name} yet.',
  'l6.lists.empty.course': 'No readings for {name} yet.',
  'l6.lists.empty.due': 'Nothing is due in {name}.',
}

export const ar: Record<string, string> = {
  'l6.lists.progress': '{finished} من {counted} مكتمل',
  'l6.lists.overdue': '{count} قراءات تجاوزت موعدها، أقدمها من {dayKey}.',
  'l6.lists.reminder': 'قراءة مستحقة في {dayKey}',
  'l6.lists.reasonPinned': 'ثبّتها بنفسك',
  'l6.lists.reasonDue': 'مستحقة في {dayKey}',
  'l6.lists.reasonOrder': 'التالية في {listTitle}',
  'l6.lists.empty.list': 'لا شيء في {name} بعد.',
  'l6.lists.empty.course': 'لا توجد قراءات لـ {name} بعد.',
  'l6.lists.empty.due': 'لا شيء مستحق في {name}.',
}

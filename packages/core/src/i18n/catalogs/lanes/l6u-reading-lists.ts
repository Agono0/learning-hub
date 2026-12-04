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

/**
 * Message keys owned by a focus session writing itself back to its plan block (spec 08 file 18,
 * AMB-1804): the planned and actual minutes on a block, the pending mark and the unassigned line.
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'focWriteBack.planned': 'Planned {n} min',
  'focWriteBack.done': 'Done {n} min',
  'focWriteBack.partial': 'In progress, {n} min so far',
  'focWriteBack.pending':
    'Session time not saved to this block yet. It will be retried when you next open this page.',
  'focWriteBack.unassigned': '{n} min not on a block',
}

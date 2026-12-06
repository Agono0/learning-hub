/**
 * Message keys owned by the planner lane for the plan export card (spec 19.8 PLN-170).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'pln.export.title': 'Export the plan as a calendar file',
  'pln.export.desc':
    'A calendar file you own: every dated study block and exam in the range, at the time you planned it. Open it in Google Calendar, Apple Calendar or Outlook.',
  'pln.export.range': '{from} to {to}',
  'pln.export.events': '{count, plural, one {# event} other {# events}}',
  'pln.export.skipped':
    '{count, plural, one {# item has no time, so it is left out} other {# items have no time, so they are left out}}.',
  'pln.export.series': 'A repeating block is written as its dated events, not as a repeating rule.',
  'pln.export.privacy':
    'The file holds block titles, days and times only. No answers, notes or session history are in it.',
  'pln.export.download': 'Download calendar file',
  'pln.export.loading': 'Checking what would be exported',
  'pln.export.error': 'Could not prepare the export.',
  'pln.export.retry': 'Try again',
  'pln.export.empty': 'No study blocks or exams in this range yet.',
  'pln.export.overCap':
    '{count, plural, one {# event is} other {# events are}} more than one file can hold: {cap} is the most.',
  'pln.export.overCapHint': 'Nothing was exported. Export {from} to {to} instead.',
}

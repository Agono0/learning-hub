/**
 * Message keys owned by unit C4, lane B (spec 08 file 17, AMB-1700 to AMB-1706, and spec 08 file
 * 30 for the room clock): the long-session plan, its extensions, overtime, a long pause, the
 * prompts, the honest report and the export. Add this lane's keys here, in both locales, and
 * nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'c4b.long.title': 'Long sessions',
  'c4b.long.subtitle': 'Plan a long block, extend it, and see the minutes you actually spent.',
  'c4b.long.length': 'Session length',
  'c4b.long.custom': 'Custom minutes',
  'c4b.long.start': 'Start session',
  'c4b.long.elapsed': 'Elapsed',
  'c4b.long.left': 'Left',
  'c4b.long.overtime': 'Overtime',
  'c4b.long.overtimeValue':
    '{n, plural, zero {no min} one {# min} two {# min} few {# min} many {# min} other {# min}} past the planned end',
  'c4b.long.capped': 'Over 16 hours',
  'c4b.long.extend': 'Extend',
  'c4b.long.pause': 'Pause',
  'c4b.long.resume': 'Resume',
  'c4b.long.end': 'End session',
  'c4b.long.extensions': 'Extensions',
  'c4b.long.refused': 'That extension is not available.',
  'c4b.long.promptOff': 'Turn these prompts off',
  'c4b.long.display': 'Shared display',
  'c4b.long.roomTime': 'Show the room time on the shared display',
  'c4b.long.displayLabel': 'Display label',
  'c4b.long.noSync': 'The timer is shared. The wall clock is not synchronised.',
  'c4b.long.noAdvice': 'No advice about when to work or sleep is written here.',
  'c4b.long.labelClaim': 'A display label does not claim a benefit.',
  'c4b.long.timeSetting': 'Time of day display setting',
  'c4b.long.recorded': 'Recorded: the session start and end.',
  'c4b.long.report': 'Session report',
  'c4b.long.planned': 'Planned',
  'c4b.long.actual': 'Actual',
  'c4b.long.crossed': 'This session crossed midnight, and each day carries its own minutes.',
  'c4b.long.dayRow': '{day}: {minutes} min',
  'c4b.long.longest': 'Longest session',
  'c4b.long.exportCsv': 'Download CSV',
  'c4b.long.exportJson': 'Download JSON',
  'c4b.long.exportWarn': 'This export is large, so it streams and warns before it starts.',
  'c4b.long.empty': 'No sessions yet.',
  'c4b.long.minutes':
    '{n, plural, zero {# min} one {# min} two {# min} few {# min} many {# min} other {# min}}',
}

/**
 * Message keys owned by the worklog route (spec S3-18: tracked time, per day and per task).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'worklog.history.worry': 'Saved worry text',
  'worklog.history.gratitude': 'Saved gratitude',
  'worklog.history.wins': 'Saved small wins',
  'worklog.history.days': 'Recorded days',
  'worklog.history.title': 'Journal history',
  'worklog.history.entry.aria': 'Saved reflection {date}',
  'worklog.history.entry.title': 'Saved reflection: {date}',
  'worklog.history.entry.readOnly':
    "Read-only. This view does not change today's entry or award rewards.",
  'worklog.history.entry.mood': 'Mood',
  'worklog.history.entry.moodValue': '{mood} of {scale} (recorded)',
  'worklog.history.entry.notRecorded': 'Not recorded',
  'worklog.history.entry.wins': 'Small wins',
  'worklog.history.entry.gratitude': 'Gratitude',
  'worklog.history.entry.worry': 'Worry text',
  'worklog.history.entry.worryNote':
    'Hidden for display only, not encryption or access control. Month search includes this field.',
  'worklog.history.entry.hideWorry': 'Hide worry text',
  'worklog.history.entry.revealWorry': 'Reveal worry text',
  'worklog.history.panel.title': 'Read-only Journal history',
  'worklog.history.panel.intro':
    'Browse saved reflections one local calendar month at a time. No past entry is edited here.',
  'worklog.history.panel.previousMonth': 'Previous month',
  'worklog.history.panel.monthLabel': 'History month',
  'worklog.history.panel.nextMonth': 'Next month',
  'worklog.history.panel.currentMonth': 'Current month',
  'worklog.history.panel.refresh': 'Refresh month',
  'worklog.history.panel.searchLabel': 'Search loaded month reflections',
  'worklog.history.panel.scope':
    'Only {from} through {to}: small wins, gratitude and worry text. This is not whole-history search. Worry hiding is display-only, and matches can reveal its presence.',
  'worklog.history.panel.loading': 'Loading saved month…',
  'worklog.history.panel.loadFailed': 'Could not load this month.',
  'worklog.history.panel.retry': 'Retry history',
  'worklog.history.panel.count':
    '{count, plural, one {# recorded entry in {month}.} other {# recorded entries in {month}.}}',
  'worklog.history.panel.matching': '{count, plural, one {# matching.} other {# matching.}}',
  'worklog.history.panel.empty': 'No saved entries in this month.',
  'worklog.history.panel.noMatches': 'No matching reflections in the loaded month.',
  'worklog.history.panel.moodNone': 'Mood not recorded',
  'worklog.history.panel.moodRecorded': 'Recorded mood {mood}/{scale}',
  'worklog.history.panel.selectPrompt': 'Select a recorded day to read its saved reflection.',
  'worklog.title': 'Worklog',
  'worklog.subtitle': 'Where your tracked time actually went, day by day and task by task',
  'worklog.range.label': 'Worklog range',
  'worklog.range.day': 'Today',
  'worklog.range.week': 'This week',
  'worklog.export': 'Export CSV',
  'worklog.loading': 'Loading your tracked time…',
  'worklog.empty.title': 'No tracked time yet',
  'worklog.empty.body':
    'Start tracking from a task today or from a focus session, and the sessions appear here.',
  'worklog.what': 'your tracked time',
  'worklog.rollups.label': 'Time rollups',
  'worklog.badge.today': 'today',
  'worklog.sessions.count': '{count, plural, one {# session} other {# sessions}}',
  'worklog.perDay': 'Per day',
  'worklog.perTask': 'Per task',
  'worklog.taskFallback': 'Task {id}',
  'worklog.sessions.help':
    "Logged something twice? Delete the wrong session and the task's per-day time is recalculated.",
  'worklog.session.started': 'started {time}',
  'worklog.session.deleteAria': 'Delete the {duration} session on {day}',
  'worklog.delete.confirm': 'Confirm delete',
  'worklog.delete.keep': 'Keep',
  'worklog.delete.failed': "That correction didn't stick. Try again.",
  'worklog.duration.hours': '{hours}h',
  'worklog.duration.minutes': '{minutes}m',
  'worklog.duration.hoursMinutes': '{hours}h {minutes}m',
  'worklog.source.manual': 'Manual',
  'worklog.source.focus': 'Focus',
  'worklog.source.idle': 'Idle',
  'worklog.delete.retry': 'Try again',
  'worklog.sessions.empty': 'No focus sessions yet. Start one from a scene, or log one above.',
  'worklog.sessions.editedAfterWindow': 'Edited after the 7-day window',
  'worklog.session.date.aria': 'Session date',
  'worklog.session.startTime.aria': 'Start time',
  'worklog.session.minutes.aria': 'Minutes focused',
  'worklog.session.editRating.aria': 'Edit rating',
  'worklog.session.delete.aria': 'Delete session',
}






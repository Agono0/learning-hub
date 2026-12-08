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






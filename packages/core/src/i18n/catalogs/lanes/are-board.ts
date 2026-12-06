/**
 * Message keys owned by lane ARE-BOARD (spec 24.13 exam reminders, 24.21
 * teacher board, 24.26 class analytics). Add this lane's keys here, in both
 * locales, and nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  // The reminder cadence on the exam dates screen (ARE-158, ARE-426).
  'exam.reminders.title': 'Reminders',
  'exam.reminders.edit': 'Edit reminders',
  'exam.reminders.note':
    'Pick the milestones you want a reminder on. Changing them reschedules what has not fired yet; a reminder that already went out stays sent.',
  'exam.reminders.milestones': 'Milestones',
  'exam.reminders.milestone.days': '{count, plural, one {# day before} other {# days before}}',
  'exam.reminders.morningOf': 'Morning of the exam',
  'exam.reminders.morningTime': 'Reminder time',
  'exam.reminders.save': 'Save reminders',
  'exam.reminders.saving': 'Saving…',
  'exam.reminders.pending.title': 'Will fire',
  'exam.reminders.pending.none': 'No reminder is scheduled for this date.',
  'exam.reminders.fires.milestone': '{days}, {at}',
  'exam.reminders.fires.morningOf': 'Morning of the exam, {at}',
  'exam.reminders.settled.title': 'Already sent',
  'exam.reminders.settled.delivered': 'Sent {at}',
  'exam.reminders.settled.suppressed': 'Skipped: {reason}',
  'exam.reminders.reason.suppress_master': 'notifications are off',
  'exam.reminders.reason.suppress_dnd': 'do not disturb was on',
  'exam.reminders.reason.suppress_quiet_hours': 'quiet hours',
  'exam.reminders.reason.suppress_channel': 'the exam countdown channel is off',
  'exam.reminders.reason.suppress_channel_hours': 'outside the channel hours',
  'exam.reminders.reason.suppress_cap': 'the daily cap was reached',
  'exam.reminders.failed': "We couldn't save your reminders. Try again.",

  // The teacher's board (ARE-216).
  'exam.board.title': 'Exam board',
  'exam.board.subtitle': 'Every exam in this workspace, with its sittings and grading queue',
  'exam.board.failed': "We couldn't read the board. Try again.",
  'exam.items.failed': "We couldn't read this exam's questions. Try again.",
  'exam.board.refused.title': 'Teachers only',
  'exam.board.refused.body':
    'The board is a teacher surface. Ask a teacher or the workspace owner to open it.',
  'exam.board.empty.title': 'No exams here yet',
  'exam.board.empty.body':
    'Share an exam into this workspace and its sittings and grading queue show up here.',
  'exam.board.empty.action': 'Open exams',
  'exam.board.back': 'All exams',
  'exam.board.tile.open': '{count, plural, one {# sitting open} other {# sittings open}}',
  'exam.board.tile.ungraded':
    '{count, plural, one {# waiting for grading} other {# waiting for grading}}',
  'exam.board.tile.none': 'No sittings yet',
  'exam.board.tile.mean': 'Class average {score}',
  'exam.board.tile.meanSuppressed': 'Class average shows after {min} scored sittings',
  'exam.board.tile.archived': 'Archived',

  // The item analysis of one exam (ARE-248, ARE-249).
  'exam.items.title': 'Per-question results',
  'exam.items.hint':
    'Percentages are over the answers given, with the counts they come from. Practice drills are left out.',
  'exam.items.suppressed':
    'Too few sittings to show class figures yet ({count} of {min}). The counts stay visible.',
  'exam.items.drills':
    '{count, plural, one {# practice drill left out.} other {# practice drills left out.}}',
  'exam.items.question': 'Question',
  'exam.items.asked': 'Asked',
  'exam.items.answered': 'Answered',
  'exam.items.skipped': 'Skipped',
  'exam.items.accuracy': 'Right rate',
  'exam.items.avgTime': 'Avg. time',
  'exam.items.lowSample': 'Small sample',
  'exam.items.key': 'Key',
  'exam.items.dead': 'Nobody picked this',
  'exam.items.none': 'No closed sitting has a graded question yet.',
  'exam.common.retry': 'Try again',
  'exam.history.profilesFailed': 'We could not load your profiles, so the profile filter is not shown.',
  'exam.items.sittings':
    '{count, plural, one {Read from # closed sitting.} other {Read from # closed sittings.}}',
}

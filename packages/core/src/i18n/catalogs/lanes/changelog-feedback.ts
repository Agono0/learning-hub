/**
 * Message keys for the course-authoring changelog screen
 * (apps/web/src/components/course-authoring/ChangelogFeedbackStudio.tsx). Its keys live here, in both
 * locales, and nowhere else.
 *
 * The screen carried its own `COPY` map with an English half and an Arabic half, picked by locale at
 * render, so its Arabic sat outside every i18n gate: no check could see it and the next edit to it
 * would have been unverified. The keys keep the map's own shape, with `tabs.` for the three tab
 * labels.
 */
export const en: Record<string, string> = {
  'changelogFeedback.title': 'Course authoring',
  'changelogFeedback.subtitle': 'What changed in this edition, the note that goes above it, and what learners said.',
  'changelogFeedback.tabs.changelog': 'Changelog',
  'changelogFeedback.tabs.inbox': 'Feedback',
  'changelogFeedback.tabs.release': 'Release note',
  'changelogFeedback.course': 'Course id',
  'changelogFeedback.edition': 'Edition',
  'changelogFeedback.load': 'Read',
  'changelogFeedback.courseHint': 'The course id and the edition you are writing for, for example 2026-autumn.',
  'changelogFeedback.gateHint': 'Both are required before anything can be read. Enter the course id and the edition.',
  'changelogFeedback.loaded': 'Reading',
  'changelogFeedback.confirmRelease': 'Learners see this note as soon as it is saved. Save it?',
  'changelogFeedback.confirm': 'Save it',
  'changelogFeedback.cancel': 'Not yet',
  'changelogFeedback.counts': 'Counts',
  'changelogFeedback.changes': 'Changes',
  'changelogFeedback.document': 'As the learner reads it',
  'changelogFeedback.empty': 'Nothing has changed in this edition yet.',
  'changelogFeedback.emptyHint': 'Add one change and it appears here and in the document below it.',
  'changelogFeedback.error': 'The changelog could not be read.',
  'changelogFeedback.retry': 'Try again',
  'changelogFeedback.kind': 'What happened',
  'changelogFeedback.entity': 'What it happened to',
  'changelogFeedback.key': 'Its id',
  'changelogFeedback.label': 'Its name',
  'changelogFeedback.add': 'Add the change',
  'changelogFeedback.added': 'Change added.',
  'changelogFeedback.release': 'Release note',
  'changelogFeedback.releaseHint': 'Up to {max} characters. Editable for ten minutes after you save it; earlier text is kept.',
  'changelogFeedback.save': 'Save the note',
  'changelogFeedback.edit': 'Save the edit',
  'changelogFeedback.saved': 'Note saved.',
  'changelogFeedback.edited': 'Note edited, the earlier text is kept.',
  'changelogFeedback.noNote': 'No note on this edition yet.',
  'changelogFeedback.history': 'Earlier text',
  'changelogFeedback.inboxEmpty': 'No learner has written about this course yet.',
  'changelogFeedback.unread': 'Unread',
  'changelogFeedback.read': 'Mark read',
  'changelogFeedback.reply': 'Reply',
  'changelogFeedback.replyHint': 'One reply per learner per note.',
  'changelogFeedback.replied': 'Replied.',
  'changelogFeedback.withdrawn': 'Withdrawn',
  'changelogFeedback.issues': 'Issues',
  'changelogFeedback.issuesEmpty': 'No notes have been merged into an issue.',
  'changelogFeedback.close': 'Close the issue',
  'changelogFeedback.reason': 'Why it is closed',
  'changelogFeedback.closed': 'Issue closed, every note is kept.',
  'changelogFeedback.counts2': 'notes',
}

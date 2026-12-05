/**
 * Message keys owned by the teaching-system lane: the per-course teaching selector and the
 * learner's own adaptation record on the course page. Both locales live here and nowhere else.
 *
 * The words are deliberately plain about what a system changes and what its evidence is: this
 * screen exists so a course owner can see the difference a choice makes, not to sell a method.
 */
export const en: Record<string, string> = {
  'tch.title': 'How this course teaches',
  'tch.subtitle':
    'The teaching system changes what a session does — its order, its size, which cards it serves — not just what the page says.',
  'tch.loading': 'Reading the course teaching system',
  'tch.error': 'Could not load the teaching system. Try again.',
  'tch.system': 'Teaching system',
  'tch.default': 'The app default',
  'tch.changes': 'What it changes',
  'tch.evidence': 'Evidence',
  'tch.caveat': 'Caveat',
  'tch.resolved': 'What your next session will do',
  'tch.why': 'Set by',
  'tch.default.layer': 'the app default',
  'tch.system.layer': 'the course teaching system',
  'tch.course.layer': 'the course',
  'tch.profile.layer': 'your profile',
  'tch.override.layer': 'your own choice',
  'tch.mine.title': 'Your adaptation for this course',
  'tch.mine.hint':
    'Only you can set this, and only you can see it. It overrides the course choice where the two disagree.',
  'tch.mine.applyProfile': 'Apply this to my sessions',
  'tch.mine.sessionLimit': 'Cards per session',
  'tch.mine.newItems': 'New cards per session (empty: the session limit)',
  'tch.mine.order': 'Order',
  'tch.mine.order.default': 'Follow the course',
  'tch.mine.recognition': 'Allow multiple-choice cards',
  'tch.save': 'Save',
  'tch.saved': 'Saved',
  'tch.clear': 'Use the course default',
  'tch.cleared': 'Back to the course default',
  'tch.rejected.title': 'Not offered, and why',
  'tch.heuristic': 'A heuristic, not a classroom result.',
  'tch.onlySelf': 'A course owner can never see or set this.',
}

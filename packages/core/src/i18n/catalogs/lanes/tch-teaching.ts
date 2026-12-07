/**
 * Message keys owned by the teaching-system lane: the per-course teaching selector, the learner's
 * own adaptation record on the course page, and the line that says which system a session follows.
 * Both locales live here and nowhere else.
 *
 * The words are deliberately plain about what a system changes and what its evidence is: this
 * screen exists so a course owner can see the difference a choice makes, not to sell a method.
 *
 * The `tch.sys.*`, `tch.profile.*` and `tch.rejected.*` values repeat the registry's English text
 * exactly. packages/core/tests/teaching-copy.test.ts holds the two together.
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
  'tch.profile.layer': 'your profile',
  'tch.system.layer': 'system',
  'tch.course.layer': 'course',
  'tch.override.layer': 'override',
  'tch.default.layer': 'default',
  'tch.profile.mechanisms': 'What it does, and the limit of each',
  'tch.profile.notYet': 'Not built yet, and what each one needs first',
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

  // The line under a course session's header: which system this session follows.
  'tch.session.system': 'This session follows: {system}',
  'tch.session.default': 'This session follows the app default',

  // Words a resolved value can take, shown in place of the raw value.
  'tch.value.unset': 'Not set',
  'tch.value.yes': 'Yes',
  'tch.value.no': 'No',
  'tch.value.auto': 'Automatic (the app queue)',
  'tch.value.blocked': 'Blocked',
  'tch.value.interleaved': 'Mixed (interleaved)',

  // Teaching systems: the registry's text, word for word.
  'tch.sys.blocked.label': 'Blocked practice',
  'tch.sys.adaptive-new-dose.label': 'Adaptive new-card dose',

  // The learner profile: the registry's text, word for word.

  // Approaches that are not course options: the registry's text, word for word.
  'tch.sys.blocked.blurb':
    'One topic at a time: cards stay grouped by deck and lesson instead of mixing.',
  'tch.sys.blocked.changes':
    'session order — groups cards back into deck (or lesson) blocks instead of interleaving',
  'tch.sys.blocked.evidence':
    'Brunmair & Richter (2019), Psychological Bulletin 145:1029 — g = 0.42 overall, g = 0.34 for maths, g = -0.39 for word materials; Rohrer & Taylor (2007); Rohrer et al. (2020) d = 0.83',
  'tch.sys.blocked.caveat':
    'Blocking is the better choice for vocabulary and word lists, and unclear for prose.',
  'tch.sys.recall-formats.label': 'Recall formats only (no multiple choice)',
  'tch.sys.recall-formats.blurb':
    'Multiple-choice cards are left out of the session, so every answer is produced, not recognised.',
  'tch.sys.recall-formats.changes':
    'item selection — multiple-choice cards are excluded from the session entirely',
  'tch.sys.recall-formats.evidence':
    'Rowland (2014), Psychological Bulletin 140:1432 — recall formats beat recognition; Adesope et al. (2017) g = 0.61; Yang et al. (2021) g = 0.499 over 222 classroom studies',
  'tch.sys.adaptive-new-dose.blurb':
    'The number of new cards per session follows how you have been doing, aiming near 85% correct.',
  'tch.sys.adaptive-new-dose.changes':
    'session composition — the never-seen card dose is derived from recent accuracy',
  'tch.sys.adaptive-new-dose.evidence':
    'Wilson, Shenhav, Straccia & Cohen (2019), Nature Communications 10:4646 — ~85.87% accuracy is the fastest-learning point for gradient-descent learners (simulation, not a classroom trial)',
  'tch.sys.adaptive-new-dose.caveat':
    'A heuristic. It is not proven in classrooms, and the app must say so wherever it shows it.',
  'tch.rejected.spaced-repetition.label': 'Spaced repetition',
  'tch.rejected.spaced-repetition.reason':
    'It is the engine (FSRS-6 plus per-deck retention and interval ceiling). A course that "chooses" it behaves exactly like every other course.',
  'tch.rejected.expanding-intervals.label': 'Expanding intervals',
  'tch.rejected.expanding-intervals.reason':
    'A settled negative result: expanding, equal and contracting relative schedules did not differ (Karpicke & Bauernschmidt 2011), and a toggle would only make FSRS worse.',
  'tch.rejected.retrieval-practice.label': 'Retrieval practice',
  'tch.rejected.retrieval-practice.reason':
    'Every review in this app is already a retrieval attempt. The one real lever is retrieval effort, which ships as the recall-formats system.',
  'tch.rejected.dual-coding.label': 'Dual coding',
  'tch.rejected.dual-coding.reason':
    'A theory of representation with no intervention effect size of its own; the app already supports images, occlusion and sketch cards. No session-level difference to sell.',
  'tch.rejected.desirable-difficulty.label': 'Desirable difficulty',
  'tch.rejected.desirable-difficulty.reason':
    'A principle, not a technique: it has no operational content of its own, and its predictions are not uniform (interleaving helps maths and hurts word lists).',
  'tch.rejected.generation-effect.label': 'Generation effect',
  'tch.rejected.generation-effect.reason':
    'Duplicate of the testing effect and of the existing generation ladder; producing an answer from a cue is what retrieval practice already measures.',
  'tch.rejected.pretesting.label': 'Pretesting / errorful generation',
  'tch.rejected.pretesting.reason':
    'Contested: post-testing (d = 0.74) beat pre-testing (d = 0.35) and was the only one that transferred (Latimier et al. 2021). It stays available as the queue’s own pretest mode, not as a claim.',
  'tch.rejected.feedback-timing.label': 'Delayed feedback',
  'tch.rejected.feedback-timing.reason':
    'Already a per-deck switch (`decks.delayed_feedback`) that the review route honours; making it a course system would duplicate it.',
  'tch.profile.attention-and-initiation.label': 'Short session, few new cards',
  'tch.profile.attention-and-initiation.blurb':
    'A session with a stated end, and a small number of unseen cards. You can raise either yourself at any time.',
}

/**
 * Message keys owned by lane A14 for the hand-marks page (/course-authoring/hand-marks): hand
 * overrides for the alignment and Bloom readings, hand slugs, plan blocks from time estimates and
 * the merge progress acknowledgement (LMS-295, 297, 300, 302, 279, 288). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * The Arabic keeps labels short and reads the prose the way an Egyptian user would say it.
 */
export const en: Record<string, string> = {
  'a14.hand.authoringTools': 'Authoring tools',
  'a14.hand.title': 'Hand marks',
  'a14.hand.intro':
    'The automatic checks read words, not meaning. Here you can overrule them on a course you are editing. Your value is kept next to the automatic one, and nothing in the course file changes.',
  'a14.hand.local':
    'These marks are saved in this browser only. They do not follow you to another device, and clearing this site\u2019s data removes them.',
  'a14.hand.loading': 'Reading your course…',
  'a14.hand.empty.title': 'No course to mark yet',
  'a14.hand.empty.body':
    'Open the course authoring page, paste or import a course, then come back here.',
  'a14.hand.empty.action': 'Go to course authoring',
  'a14.hand.error.title': 'This course could not be read',
  'a14.report.severity.warning': '{count, plural, one {# warning} other {# warnings}}',
  'a14.report.severity.notice': '{count, plural, one {# notice} other {# notices}}',
  'a14.report.severity.info': '{count, plural, one {# info} other {# info}}',
  'a14.report.ignoredHidden': '{count, plural, one {# hidden by ignored rules} other {# hidden by ignored rules}}',
  'a14.report.stats': '{modules, plural, one {# module} other {# modules}}, {lessons, plural, one {# lesson} other {# lessons}}, {exercises, plural, one {# exercise} other {# exercises}}, {skills, plural, one {# skill} other {# skills}}, {projects, plural, one {# project} other {# projects}}.',
  'a14.report.noOutcomes': 'This course lists no outcomes.',
  'a14.report.matched': 'matched',
  'a14.report.noLesson': 'no lesson',
  'a14.report.lessonsList': 'Lessons: {list}.',
  'a14.report.examItems': 'Exam items: {count}.',
  'a14.report.where': 'Where:',
  'a14.report.whatItSaw': 'What it saw:',
  'a14.report.falsePositive': 'Could be wrong when:',
  'a14.report.try': 'Try:',
  'a14.report.hideRule': 'Hide this rule',
  'a14.report.hideRuleAria': 'Hide rule {title}',
  'a14.report.nothingFlagged': 'Nothing flagged',
  'a14.report.nothingFlaggedBody': 'The checks found nothing to look at. That does not prove the course is good.',
  'a14.report.showAll': 'Show all {count}',
  'a14.report.hiddenRules': 'Hidden rules:',
  'a14.report.showRuleAria': 'Show rule {id} again',
  'a14.report.showRule': '{id} (show)',
  'a14.hand.error.more':
    'There {count, plural, zero {are no more problems} one {is # more problem} two {are # more problems} few {are # more problems} many {are # more problems} other {are # more problems}} not shown.',
  'a14.hand.copyFailed': 'Copying the marks failed. Try again.',
  'a14.hand.saveFailed':
    'Your browser blocked saving. Your marks work on this page but will be lost when you leave.',
  'a14.hand.counts': '{matches} match marks · {levels} level marks · {outcomes} outcome marks',
  'a14.hand.computed': 'Automatic',
  'a14.hand.byHand': 'By hand',
  'a14.hand.clear': 'Clear',
  'a14.hand.issues.title': '{count, plural, one {# mark needs a look} other {# marks need a look}}',
  'a14.hand.issue.stale-exercise': 'That exercise is no longer in the course. The mark is ignored.',
  'a14.hand.issue.stale-lesson': 'That lesson is no longer in the course. The mark is ignored.',
  'a14.hand.issue.stale-outcome':
    'No outcome has this exact wording any more. The mark is ignored.',
  'a14.hand.issue.unknown-level': 'That is not a Bloom level. The mark is ignored.',
  'a14.hand.issue.unknown-linked-lesson': 'A linked lesson is gone. That link is dropped.',
  'a14.hand.issue.redundant': 'The automatic reading already says this. The mark changes nothing.',
  'a14.hand.issue.note-too-long': 'The note was cut to fit.',
  'a14.hand.issue.too-many': 'Too many marks in this list. Only the first ones are used.',
  'a14.hand.levels.title': 'Bloom level of each objective',
  'a14.hand.levels.hint':
    'The level comes from the first verb of the objective. Pick a level if the verb misleads.',
  'a14.hand.levels.unknown': 'No level read',
  'a14.hand.level.remember': 'Remember',
  'a14.hand.level.understand': 'Understand',
  'a14.hand.level.apply': 'Apply',
  'a14.hand.level.analyze': 'Analyze',
  'a14.hand.level.evaluate': 'Evaluate',
  'a14.hand.level.create': 'Create',
  'a14.hand.matches.title': 'Does each exercise practise its lesson objective?',
  'a14.hand.matches.hint':
    'The automatic check counts shared words and skill links. Synonyms and other languages can fool it.',
  'a14.hand.matches.matched': 'Practises the objective',
  'a14.hand.matches.unmatched': 'Does not practise it',
  'a14.hand.matches.auto': 'Automatic: {state}',
  'a14.hand.matches.overlap': 'overlap {score}%',
  'a14.hand.matches.noExercises': 'This lesson has no exercises.',
  'a14.hand.outcomes.title': 'Which lessons cover each course outcome?',
  'a14.hand.outcomes.hint':
    'Tick the lessons you say cover it. Tick none to say no lesson covers it.',
  'a14.hand.outcomes.covered': 'Covered by {count, plural, one {# lesson} other {# lessons}}',
  'a14.hand.outcomes.uncovered': 'Not covered by any lesson',
  'a14.hand.slug.title': 'Slugs',
  'a14.hand.slug.hint':
    'A slug is the short name a lesson or module is known by. Changing it changes the key learner progress is stored under.',
  'a14.hand.slug.field': 'Slug for {title}',
  'a14.hand.slug.suggest': 'Use "{slug}"',
  'a14.hand.slug.problem.empty': 'The slug is empty.',
  'a14.hand.slug.problem.too-long': 'The slug is too long.',
  'a14.hand.slug.problem.not-ascii':
    'Use letters a-z, digits and hyphens only. For a title in another script, use the suggested code.',
  'a14.hand.slug.problem.bad-shape': 'Use letters a-z, digits and single hyphens only.',
  'a14.hand.slug.problem.taken': 'Another item already uses this slug.',
  'a14.hand.slug.renameLearners':
    'Learners already have progress under "{from}". Renaming it to "{to}" will not carry that progress over.',
  'a14.hand.plan.title': 'Plan from time estimates',
  'a14.hand.plan.hint':
    'Lays the lessons you have not finished into study days, in course order. A lesson with no time uses a guess from its content size.',
  'a14.hand.plan.perDay': 'Minutes per study day',
  'a14.hand.plan.days': 'Study days',
  'a14.hand.plan.start': 'First study day',
  'a14.hand.plan.empty': 'Nothing left to plan: every lesson is done or there are no lessons.',
  'a14.hand.plan.part': 'part {index} of {of}',
  'a14.hand.plan.fromContent': 'time guessed from content',
  'a14.hand.plan.farOff': 'author time far from the content size',
  'a14.hand.plan.unplaced':
    '{minutes} minutes do not fit in these days. Add days or minutes; nothing was cut.',
  'a14.hand.plan.summary':
    '{placed, plural, one {# minute} other {# minutes}} placed in {days, plural, one {# day} other {# days}}.',
  'a14.hand.plan.blockMinutes': '{minutes} min',
  'a14.hand.plan.done': 'Finished lessons (comma separated slugs)',
  'a14.hand.merge.title': 'Before you merge: learner progress',
  'a14.hand.merge.hint':
    'Reads your saved base, your version and theirs. If the merge would remove or move a lesson, you must read the list and say you have.',
  'a14.hand.merge.noInputs':
    'Needs a base version and the other version saved on the course authoring page.',
  'a14.hand.merge.none': 'This merge does not remove or move any lesson.',
  'a14.hand.merge.conflicts':
    'The merge has conflicts to resolve first. Progress is checked once they are resolved.',
  'a14.hand.merge.missing': 'Read the list above, then acknowledge it.',
  'a14.hand.merge.stale': 'The merge changed after you acknowledged it. Read the new list.',
  'a14.hand.merge.ack': 'I have read this and I accept the effect on learner progress',
  'a14.hand.merge.acked': 'Acknowledged. You can apply the merge.',
  'a14.hand.export': 'Copy marks as JSON',
  'a14.hand.exported': 'Copied',
  'a14.authoring.title': 'Course authoring',
  'a14.authoring.subtitle': 'Review a course file, restructure it safely, and merge two versions.',
  'a14.authoring.saved.readFailed': 'Saved authoring data could not be read',
  'a14.authoring.saved.resetBody': 'Your changes will not be saved until you reset.',
  'a14.authoring.saved.reset': 'Reset saved data',
  'a14.authoring.saveFailed':
    'Could not save in this browser. The page still works until you leave it.',
  'a14.authoring.panel.course': 'Course',
  'a14.authoring.course.fileLabel': 'Course file (JSON, YAML or Markdown)',
  'a14.authoring.course.loadExample': 'Load example course',
  'a14.authoring.course.clear': 'Clear',
  'a14.authoring.course.clearTitle': 'Clear the course source?',
  'a14.authoring.course.clearBody':
    'This removes the pasted course from this browser. Review, alignment, restructure and export all read it, so what they showed goes with it. It cannot be undone.',
  'a14.authoring.course.keepIt': 'Keep it',
  'a14.authoring.course.clearSource': 'Clear the source',
  'a14.authoring.course.privacy':
    'Everything stays in this browser. Nothing is uploaded or published from this page.',
  'a14.authoring.empty.title': 'No course yet',
  'a14.authoring.empty.body':
    'Paste a course file above, or load the example, to see checks and restructure options.',
  'a14.authoring.panel.review': 'Review',
  'a14.authoring.review.empty': 'Load a valid course to see the review.',
  'a14.authoring.panel.objectives': 'Objectives and exercises',
  'a14.authoring.objectives.overlap':
    'Overlap is shared words between an objective and an exercise, or a shared skill. It is not a judgment of fit.',
  'a14.authoring.objectives.outcomes': 'Course outcomes',
  'a14.authoring.objectives.verbs': 'Objective verbs by Bloom level',
  'a14.authoring.objectives.time': 'Time',
  'a14.authoring.common.loadFirst': 'Load a valid course first.',
  'a14.authoring.panel.restructure': 'Restructure',
  'a14.authoring.panel.export': 'Export a packet',
  'a14.authoring.panel.compare': 'Compare and merge',
  'a14.authoring.compare.diff': 'Compare two versions',
  'a14.authoring.compare.merge': 'Merge with a base',
  'a14.authoring.compare.base': 'Base version (the copy you both started from)',
  'a14.authoring.compare.theirs': 'The other version',
  'a14.authoring.compare.note':
    'Your course above is the version called "yours". Matching uses slugs and exercise ids. Exercises without ids are matched by wording, which can pair the wrong ones.',
}

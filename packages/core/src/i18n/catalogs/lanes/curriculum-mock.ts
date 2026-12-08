/**
 * Message keys for the exam mode on /curriculum: the exam countdown and the timed mock paper. Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'cls.mock.examMode': 'Exam mode',
  'cls.mock.countdown': 'Countdown: {count, plural, one {# day} other {# days}}',
  'cls.mock.cepeda':
    'Cepeda window: space reviews every {min}-{max} days (10-20% of the {days}-day interval). Every {rec} days is a good default.',
  'cls.mock.chipMock': 'mock exam',
  'cls.mock.chipWorry': 'worry dump',
  'cls.mock.rest': 'rest',
  'cls.mock.examTitle': 'Exam title',
  'cls.mock.examDate': 'Exam date',
  'cls.mock.setDate': 'Set exam date',
  'cls.mock.start': 'Start mock exam ({n} min)',
  'cls.mock.worryTitle': 'Before you start: a 10-minute worry dump',
  'cls.mock.worryPlaceholder': 'Write freely about your worries…',
  'cls.mock.worryMore': 'Write {n} more characters to start the timer.',
  'cls.mock.worryReady': 'Ready. The timer starts when you press the button.',
  'cls.mock.worryStart': 'Dump done, start the timer',
  'cls.mock.paperTitle': '{title}: {count, plural, one {# question} other {# questions}}',
  'cls.mock.submit': 'Submit paper',
  'cls.mock.toastGraded': 'Mock exam graded',
  'cls.mock.result':
    'Submitted. {correct} of {scored} correct. Average skill mastery after this mock: {pKnown}%. Mastery and Elo updated.',
  'cls.mock.question': 'Question {n}',
  'cls.mock.breakdown.title': 'Per question',
  'cls.mock.breakdown.correct': 'correct',
  'cls.mock.breakdown.wrong': 'wrong',
  'cls.mock.pageTitle': 'Curriculum',
  'cls.mock.pageSubtitle': 'Backward-designed courses, a gated skill DAG, and exam mode.',
  'cls.mock.generate': 'Generate course',
  'cls.mock.genManualTitle': 'Manual curriculum builder (no AI)',
  'cls.mock.genAiTitle': 'AI course generation',
  'cls.mock.useAi': 'Use AI instead',
  'cls.mock.buildManual': 'Build manually instead',
  'cls.mock.courseTitle': 'Course title',
  'cls.mock.descOpt': 'Description (optional)',
  'cls.mock.unitTitle': 'Unit {n} title',
  'cls.mock.removeUnit': 'remove unit',
  'cls.mock.lessonTitle': 'Lesson title',
  'cls.mock.objectiveHint': 'Objective: starts with ONE Bloom verb',
  'cls.mock.removeLesson': 'Remove lesson',
  'cls.mock.addLesson': '+ lesson',
  'cls.mock.creating': 'Creating…',
  'cls.mock.create': 'Create course',
  'cls.mock.manualNote':
    'Backward design, by hand: every lesson gets one measurable Bloom-verb objective, the same rule the AI path is validated against. Retrieval cards can be added per lesson afterwards from the Decks page.',
  'cls.mock.topic': 'Topic (or pick a source)',
  'cls.mock.fromSource': '…or from an imported source',
  'cls.mock.depthLight': 'Light (2 units)',
  'cls.mock.depthStandard': 'Standard',
  'cls.mock.depthDeep': 'Deep',
  'cls.mock.designing': 'Designing…',
  'cls.mock.generateBtn': 'Generate',
  'cls.mock.aiNote':
    'Requires AI configured in Settings. Every lesson gets one measurable Bloom-verb objective.',
  'cls.mock.tracks': 'Tracks',
  'cls.mock.noCourses': 'No courses yet. Generate one.',
  'cls.mock.studyNext': 'Study next',
  'cls.mock.recUnlocks': '{count, plural, one {# skill unlocks once this is mastered} other {# skills unlock once this is mastered}}',
  'cls.mock.recUnlocked': 'unlocked, not yet mastered',
  'cls.mock.weakness': 'Weakness radar',
  // The radar's one sentence. It is built in core (weakness.ts) from these keys, never written
  // there: the percentage and the lapse count are numbers, so the translator writes the digits and
  // the plural picks its own category.
  'cls.mock.radar.none': 'No clear weaknesses yet — keep reviewing and the radar fills in.',
  'cls.mock.radar.skillAndLeech':
    'Weakest skill: {skill}. Worst leech: {leech} ({count, plural, one {# lapse} other {# lapses}}).',
  'cls.mock.radar.skill':
    'Weakest skill: {skill} ({pct, number, 0}% known). Practice it before new material.',
  'cls.mock.radar.leech': 'Watch the leeches — “{leech}” keeps slipping.',
  'cls.mock.cardRef': 'card #{id}',
  'cls.mock.leeches': 'Leeches: cards that keep slipping',
  'cls.mock.lapses': '{count, plural, one {# lapse} other {# lapses}}',
  'cls.mock.overconf':
    '{count, plural, one {# card} other {# cards}} you marked “sure” but failed.',
  'cls.mock.drill': 'Drill them on Analytics',
  'cls.mock.skillTree': 'Skill tree (unlock when prerequisites reach mastery)',
  'cls.mock.skillsAppear': 'Skills appear when courses generate them.',
  'cls.mock.eloN': 'Elo {n}',
  'cls.mock.toastGenerated': 'Course generated',
  'cls.mock.toastCreated': 'Course created',
  'cls.mock.toastSaved': 'Exam target saved',
  'cls.mock.cram':
    'Exam in less than 7 days: cramming mode. Spaced repetition cannot build new memories this fast. Prioritize your weakest skills only, do short high-intensity retrieval sessions (25 minutes max, frequent breaks), and sleep tonight, because sleep consolidates what you retrieve today. Do not pull an all-nighter: it trades tomorrow’s recall for tonight’s anxiety.',
  'cls.mock.worryPrompt':
    'Before you begin, take the next 10 minutes to write, as freely and continuously as you can, about your thoughts and feelings regarding this exam. What worries you? What are you afraid might happen? What is at stake? Don’t worry about spelling, grammar, or structure: put the worries on the page so your working memory doesn’t carry them into the exam. (Ramirez & Beilock: a 10-minute expressive writing bout before a high-stakes test significantly improves scores for anxious students.)',
  'cls.mock.unanswered': 'Not answered',
  'cls.mock.nextTitle': 'What next',
  'cls.mock.nextReview': 'Review due cards',
  'cls.mock.nextWeak': 'See your weak skills',
  'cls.mock.nextAgain': 'Take another mock',
}

/**
 * Message keys owned by lane ARE (spec 24.11 exam statistics). Add this lane's keys here, in both
 * locales, and nowhere else; keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'exam.statistics.subtitle': 'What your sittings say about your weak topics',
  'exam.statistics.profile': 'Exam',
  'exam.statistics.retry': 'Try again',
  'exam.statistics.failed': "We couldn't read your statistics. Try again.",
  'exam.statistics.empty.title': 'No closed sittings yet',
  'exam.statistics.empty.body':
    'Finish a sitting and this page fills in: accuracy per topic, your trend across sittings, and the questions you keep missing.',
  'exam.statistics.empty.action': 'Choose an exam',
  'exam.statistics.noProfile.title': 'No exam to show yet',
  'exam.statistics.noProfile.body': 'Create an exam first, then its sittings are counted here.',
  'exam.statistics.running':
    '{count, plural, one {# sitting is still open, so it is not in these numbers yet.} other {# sittings are still open, so they are not in these numbers yet.}}',
  'exam.statistics.weakest':
    'Start with {topic}: the weakest topic that has enough questions to trust.',
  'exam.statistics.topics.title': 'Topics',
  'exam.statistics.topics.hint': 'Accuracy is questions answered right over questions asked.',
  'exam.statistics.topics.name': 'Topic',
  'exam.statistics.topics.asked': 'Asked',
  'exam.statistics.topics.correct': 'Right',
  'exam.statistics.topics.accuracy': 'Accuracy',
  'exam.statistics.topics.latest': 'Last score',
  'exam.statistics.topics.lowConfidence':
    'Too few questions to show a number yet ({asked} of {min})',
  'exam.statistics.topics.none': 'No topic has been asked yet.',
  'exam.statistics.trend.title': 'Trend',
  'exam.statistics.trend.hint': "Each point is one closed sitting, on the exam's own score scale.",
  'exam.statistics.trend.single':
    'A trend needs two closed sittings. This exam has one, so its point is shown without a line.',
  'exam.statistics.trend.none': 'No closed sitting yet.',
  'exam.statistics.trend.sitting': 'Sitting',
  'exam.statistics.trend.attempt': 'Sitting #{id}',
  'exam.statistics.trend.score': 'Score',
  'exam.statistics.trend.change': 'Change',
  'exam.statistics.trend.drills':
    '{count, plural, one {# drill is counted and left out of the trend.} other {# drills are counted and left out of the trend.}}',
  'exam.statistics.repeated.title': 'Questions you keep missing',
  'exam.statistics.repeated.hint': 'A question missed in two sittings or more.',
  'exam.statistics.repeated.none': 'No question has been missed twice yet.',
  'exam.statistics.repeated.question': 'Question',
  'exam.statistics.repeated.missed': 'Missed',
  'exam.statistics.repeated.asked': 'Asked',
  'exam.statistics.repeated.untitled': 'Question with no prompt',
  'exam.statistics.repeated.capped':
    'Showing the {shown} most-missed questions; {more} more have been missed twice or more.',
  'exam.statistics.sources.line':
    '{count, plural, one {Read from # closed sitting, oldest first.} other {Read from # closed sittings, oldest first.}}',
  'exam.statistics.confusion.title': 'Cards you mix up in this exam',
  'exam.statistics.confusion.hint':
    'A pair means both cards were missed within five minutes of each other, so they may be one idea in two shapes.',
  'exam.statistics.confusion.missed':
    '{count, plural, one {Missed together once} other {Missed together # times}}',
  'exam.statistics.confusion.capped':
    'Showing the {shown} strongest pairs; {more} more are past the cap.',
  'exam.profiles.fromAttempt.namePrefix': 'From attempt {id}: ',
  'exam.profiles.fromAttempt.sourceNote': 'From sitting {id}, profile version {version}.',
}

/**
 * Message keys owned by the courses catalogue index (`/courses`, issue #2235 piece 1). Add this
 * lane's keys here, in both locales, and nowhere else: no other lane edits this file. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts), so every key starts `courses.index.`.
 */
export const en: Record<string, string> = {
  'courses.index.title': 'Courses',
  'courses.index.subtitle':
    'Structured courses with theory, practice that sticks, projects and certificates.',
  'courses.index.createWithAi': 'Create with AI',
  'courses.index.import': 'Import',
  'courses.index.starterLibrary': 'Starter Library',
  'courses.index.errorTitle': 'Could not load courses',
  'courses.index.continueKicker': 'Continue learning',
  'courses.index.resume': 'Resume',
  'courses.index.heroProgress':
    '{done}/{total} {total, plural, one {lesson} other {lessons}} done',
  'courses.index.ringLabel': '{title}: {percent}% complete',
  'courses.index.statsLabel': 'Your progress across courses',
  'courses.index.statLessonsDone': 'Lessons done',
  'courses.index.statInProgress': 'In progress',
  'courses.index.statCertified': 'Certified',
  'courses.index.cardProgress': '{done}/{total} {total, plural, one {lesson} other {lessons}}',
  'courses.index.hours': '~{hours} h',
  'courses.index.certified': 'Certified',
  'courses.index.starterHeading': 'Start in 1 click with the built-in starter library',
  'courses.index.starterBody':
    'Offline, research-backed courses with interactive exercises, worked examples and certificates. No AI key needed.',
  'courses.index.installAll':
    'Install all {count, plural, one {# starter course} other {# starter courses}}',
  'courses.index.installing': 'Installing…',
  'courses.index.install': 'Install',
  'courses.index.openCourse': 'Open course',
  'courses.index.lessonsPlural': '{count, plural, one {# lesson} other {# lessons}}',
  'courses.index.exercisesPlural': '{count, plural, one {# exercise} other {# exercises}}',
  'courses.index.starterCounts': '{lessons} · {exercises}',
  'courses.index.emptyTitle': 'Or build a custom course on any topic',
  'courses.index.emptyBody':
    'Tell any AI what you want to learn. Learning HUB turns its answer into a full course with lessons, exercises, projects and a certificate.',
  'courses.index.importLhcf': 'Import LHCF',
  'courses.index.sheetTitle': 'Built-in Starter Course Library',
  'courses.index.sheetBody':
    'Every starter course includes theory, worked examples, scheduled FSRS practice cards, a project stage and a final exam, plus curated learning-science quotes and Major/PAO mnemonic tables.',
  'courses.index.skillsPrefix': 'Looking for the skill tree and exam countdown? They live in',
  'courses.index.skillsLink': 'Skills & exams',
}

/**
 * Message keys owned by lane A16 for exam grading states (spec 24.4, ARE-052, ARE-055, ARE-056,
 * ARE-058). Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across
 * the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'exam.grading.pending.finish': 'Results unlock when you finish the exam.',
  'exam.grading.pending.sections': 'Results unlock when every section is finished.',
  'exam.grading.pending.date': 'Results unlock on {date}.',
  'exam.grading.pending.released': 'Your teacher released these results.',
  'exam.grading.log.start': 'Started',
  'exam.grading.log.save': 'Answer saved',
  'exam.grading.log.submit': 'Submitted',
  'exam.grading.log.expiry': 'Time ran out',
  'exam.grading.log.gradingRun': 'Graded',
  'exam.grading.log.regrade': 'Regraded after a key fix',
  'exam.grading.log.override': 'Score changed by a teacher',
  'exam.grading.log.teacherRelease': 'Results released by a teacher',
  'exam.grading.key.missing': 'Question {id} has no answer key and cannot be auto-graded.',
  'exam.grading.key.suspicious': 'Question {id} has a key with no accepted answers.',
  'exam.grading.oral.rubric': 'Scored on {rows} rubric rows.',
}

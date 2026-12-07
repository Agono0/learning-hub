/**
 * Message keys owned by lane A16 (spec 24.8 exam accessibility). Add this lane's keys here, in both
 * locales, and nowhere else; keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'exam.a11y.question.position': 'Question {index} of {total}',
  'exam.a11y.question.answered': 'Answered',
  'exam.a11y.question.unanswered': 'Unanswered',
  'exam.a11y.question.flagged': 'Flagged',
  'exam.a11y.map.summary': '{answered} answered, {unanswered} unanswered, {flagged} flagged',
  'exam.a11y.autosave.saved': 'Answer saved',
  'exam.a11y.time.warning': 'Time warning',
  'exam.a11y.selfcheck.title': 'Check your exam setup',
  'exam.a11y.selfcheck.pass': 'Works',
  'exam.a11y.selfcheck.fail': 'Needs a fix',
  'exam.a11y.submit.submitted': 'Exam submitted',
  'exam.a11y.selfcheck.screenReader': 'Screen reader announces the question',
  'exam.a11y.selfcheck.keyboard': 'Keyboard reaches every control',
  'exam.a11y.selfcheck.zoom': 'Text stays readable at 200 percent',
  'exam.a11y.selfcheck.tts': 'Text to speech is available for dictation',
  'exam.a11y.selfcheck.reducedMotion': 'Reduced motion is respected',
  'exam.a11y.selfcheck.fix.screenReader': 'Turn on your screen reader and reload the page.',
  'exam.a11y.selfcheck.fix.keyboard': 'Press Tab from the top and check nothing traps focus.',
  'exam.a11y.selfcheck.fix.zoom': 'Zoom the page to 200 percent and check the question text.',
  'exam.a11y.selfcheck.fix.tts': 'Enable a system voice in your device settings.',
  'exam.a11y.selfcheck.fix.reducedMotion': 'Turn on reduced motion in your system settings.',
  'exam.a11y.statement.limit.handwriting': 'No handwriting input in v1',
  'exam.a11y.statement.limit.illustrations': 'Illustrations are not described yet',
}

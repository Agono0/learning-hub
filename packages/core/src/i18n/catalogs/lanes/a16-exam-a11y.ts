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
  'exam.a11y.dictation.transcript': 'Transcript alternative for this audio question',
  'exam.a11y.submit.confirm': 'Submit the exam now?',
  'exam.a11y.aid.spacing': 'Increase text spacing',
  'exam.a11y.aid.largerText': 'Larger exam text',
  'exam.a11y.aid.lineFocus': 'Reading ruler',
  'exam.a11y.aid.lockedBeforeStart': 'Some reading aids are turned off for this sitting.',
  'exam.a11y.timer.hiddenNote': 'The timer is hidden but enforced.',
  'exam.a11y.results.simplified': 'Show the short result',
  'exam.a11y.selfcheck.title': 'Check your exam setup',
  'exam.a11y.selfcheck.pass': 'Works',
  'exam.a11y.selfcheck.fail': 'Needs a fix',
  'exam.a11y.statement.title': 'Exam accessibility',
  'exam.a11y.statement.limits': 'Known limits',
}

export const ar: Record<string, string> = {
  'exam.a11y.question.position': 'السؤال {index} من {total}',
  'exam.a11y.question.answered': 'تمت الإجابة',
  'exam.a11y.question.unanswered': 'بلا إجابة',
  'exam.a11y.question.flagged': 'معلّم',
  'exam.a11y.map.summary': '{answered} تمت إجابتها، {unanswered} بلا إجابة، {flagged} معلّمة',
  'exam.a11y.autosave.saved': 'تم حفظ الإجابة',
  'exam.a11y.time.warning': 'تنبيه بالوقت',
  'exam.a11y.dictation.transcript': 'بديل نصي للسؤال الصوتي',
  'exam.a11y.submit.confirm': 'هل تريد تسليم الاختبار الآن؟',
  'exam.a11y.aid.spacing': 'زيادة تباعد النص',
  'exam.a11y.aid.largerText': 'نص اختبار أكبر',
  'exam.a11y.aid.lineFocus': 'مسطرة القراءة',
  'exam.a11y.aid.lockedBeforeStart': 'بعض وسائل القراءة موقوفة لهذه الجلسة.',
  'exam.a11y.timer.hiddenNote': 'المؤقت مخفي لكنه مطبَّق.',
  'exam.a11y.results.simplified': 'عرض النتيجة المختصرة',
  'exam.a11y.selfcheck.title': 'تحقق من إعدادات الاختبار',
  'exam.a11y.selfcheck.pass': 'يعمل',
  'exam.a11y.selfcheck.fail': 'يحتاج إصلاحًا',
  'exam.a11y.statement.title': 'إتاحة الاختبارات',
  'exam.a11y.statement.limits': 'حدود معروفة',
}

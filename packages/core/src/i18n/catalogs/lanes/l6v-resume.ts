/**
 * Message keys owned by lane 6v for resume and reading history (spec 18.46 RSM-001 to RSM-007).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6v.resume.progress': '{percent}% read',
  'l6v.resume.continue': 'Continue {title}, {percent}% read',
  'l6v.resume.resumedAt': 'Resumed at {percent}%',
  'l6v.resume.positionEstimated': 'Position estimated at {percent}%',
  'l6v.resume.start': 'Start reading',
  'l6v.resume.startOver': 'Start over',
  'l6v.resume.choicePrompt':
    'This document is open further ahead on another device. Start at {newest}% or stay at {here}%?',
  'l6v.resume.choiceRemember': 'Remember for this document',
  'l6v.resume.historyOff': 'Reading history is off',
  'l6v.resume.pageRestored': 'Back on page {page}',
}

export const ar: Record<string, string> = {
  'l6v.resume.progress': 'تمت قراءة {percent}%',
  'l6v.resume.continue': 'أكمل {title}، تمت قراءة {percent}%',
  'l6v.resume.resumedAt': 'تم الاستئناف عند {percent}%',
  'l6v.resume.positionEstimated': 'الموضع تقديري عند {percent}%',
  'l6v.resume.start': 'ابدأ القراءة',
  'l6v.resume.startOver': 'ابدأ من البداية',
  'l6v.resume.choicePrompt':
    'هذا المستند مفتوح في موضع أبعد على جهاز آخر. أتبدأ من {newest}% أم تبقى عند {here}%؟',
  'l6v.resume.choiceRemember': 'تذكّر هذا المستند',
  'l6v.resume.historyOff': 'سجل القراءة متوقف',
  'l6v.resume.pageRestored': 'عدت إلى الصفحة {page}',
}

/**
 * Message keys owned by lane 7h for idle handling in reading sessions (spec 18.70 IDG-001 to IDG-003).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7h.idle.sentence': 'You were away for {minutes} minutes',
  'l7h.idle.keep': 'Keep the time',
  'l7h.idle.break': 'Take a break',
  'l7h.idle.discard': 'Discard the gap',
  'l7h.idle.summary': 'Counted {counted} min, removed {removed} min',
  'l7h.idle.endedUnanswered': 'The session ended at your last activity',
}

export const ar: Record<string, string> = {
  'l7h.idle.sentence': 'كنت بعيدًا لمدة {minutes} دقيقة',
  'l7h.idle.keep': 'احتفظ بالوقت',
  'l7h.idle.break': 'خذ استراحة',
  'l7h.idle.discard': 'استبعد الفترة',
  'l7h.idle.summary': 'احتُسب {counted} دقيقة، واستُبعد {removed} دقيقة',
  'l7h.idle.endedUnanswered': 'انتهت الجلسة عند آخر نشاط لك',
}

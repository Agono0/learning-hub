/**
 * Message keys owned by lane 7b for reading session tools (spec 18.43 FCL-001 to FCL-007).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7b.sessions.timer': '{minutes} min this session',
  'l7b.sessions.goalProgress': '{current} of {target} {unit}',
  'l7b.sessions.goalReached': 'You reached {target} {unit}.',
  'l7b.sessions.pace': 'About {slow} to {fast} minutes left',
  'l7b.sessions.break': 'You have been reading a while. A break when you want one.',
  'l7b.sessions.focusOn': 'Focus mode on. {held} reminders waiting until you finish.',
  'l7b.sessions.focusOff': 'Focus mode off.',
}

export const ar: Record<string, string> = {
  'l7b.sessions.timer': '{minutes} دقيقة في هذه الجلسة',
  'l7b.sessions.goalProgress': '{current} من {target} {unit}',
  'l7b.sessions.goalReached': 'وصلت إلى {target} {unit}.',
  'l7b.sessions.pace': 'بقي نحو {slow} إلى {fast} دقيقة',
  'l7b.sessions.break': 'قرأت لفترة. خذ استراحة وقتما تشاء.',
  'l7b.sessions.focusOn': 'وضع التركيز مفعّل. {held} تذكيرات تنتظر حتى تنتهي.',
  'l7b.sessions.focusOff': 'وضع التركيز متوقف.',
}

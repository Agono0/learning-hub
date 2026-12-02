/**
 * Message keys owned by L10a arena, dialectic, economy (spec 28 to 31, 47). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'arena.grade.again': 'Again',
  'arena.grade.hard': 'Hard',
  'arena.grade.good': 'Good',
  'arena.grade.easy': 'Easy',
  'arena.state.new': 'New',
  'arena.state.learning': 'Learning',
  'arena.state.review': 'Review',
  'arena.state.relearning': 'Relearning',
  'arena.recap.scheduleTitle': '{state} · rep {reps}',
  'arena.recap.scheduleLine': '→ {state} {due}',
  'arena.due.now': 'due now',
  'arena.due.minutes': 'in {count}m',
  'arena.due.hours': 'in {count}h',
  'arena.due.days': 'in {count}d',
}

export const ar: Record<string, string> = {
  'arena.grade.again': 'أعد',
  'arena.grade.hard': 'صعب',
  'arena.grade.good': 'جيد',
  'arena.grade.easy': 'سهل',
  'arena.state.new': 'جديدة',
  'arena.state.learning': 'قيد التعلّم',
  'arena.state.review': 'مراجعة',
  'arena.state.relearning': 'إعادة تعلّم',
  'arena.recap.scheduleTitle': '{state} · تكرار {reps}',
  'arena.recap.scheduleLine': '→ {state} {due}',
  'arena.due.now': 'مستحقة الآن',
  'arena.due.minutes': 'خلال {count} د',
  'arena.due.hours': 'خلال {count} س',
  'arena.due.days': 'خلال {count} ي',
}

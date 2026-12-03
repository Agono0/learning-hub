/**
 * Message keys for the planner board keyboard route (spec 69 AXS-104 rule 4): picking a task from
 * the Unscheduled tray and scheduling it on a day with real buttons, not click handlers on divs.
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'planner.board.hintPick': 'Pick a task from Unscheduled, then choose a day.',
  'planner.board.hintChosen': 'Selected: {title}. Now choose a day.',
  'planner.board.trayAria': 'Select {title} to schedule it',
  'planner.board.dayButton': 'Schedule here',
  'planner.board.dayButtonAria': 'Schedule here: {title}, {day}',
}

export const ar: Record<string, string> = {
  'planner.board.hintPick': 'اختر مهمة من قائمة غير المجدولة، ثم اختر يومًا.',
  'planner.board.hintChosen': 'المحددة: {title}. اختر الآن يومًا.',
  'planner.board.trayAria': 'حدد {title} لجدولتها',
  'planner.board.dayButton': 'جدولها هنا',
  'planner.board.dayButtonAria': 'جدولها هنا: {title}، {day}',
}

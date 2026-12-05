/**
 * Message keys owned by the study-timers lane for the daily focus goal (AMB-903.4).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'focusGoal.title': 'Daily focus goal',
  'focusGoal.subtitle':
    'A number of focused minutes you choose for yourself. It is yours: missing it breaks nothing.',
  'focusGoal.todayHeading': 'Today',
  'focusGoal.progressLine': '{done} of {goal} min focused',
  'focusGoal.remainingLine': '{minutes} min left',
  'focusGoal.remainingBlocks':
    '{minutes, plural, one {{minutesText} min left} other {{minutesText} min left}} · {blocks, plural, =0 {less than one whole block} one {{blocksText} whole block} other {{blocksText} whole blocks}} of {block} min',
  'focusGoal.nextBlock': 'Next block: {minutes} min',
  'focusGoal.nextBlockNone': 'Nothing left that is worth a whole block.',
  'focusGoal.metLine': 'Goal met: {done} of {goal} min',
  'focusGoal.overLine': '{minutes} min past the goal',
  'focusGoal.restDayTitle': 'Rest day',
  'focusGoal.restDayBody':
    'No goal today. Minutes you record still count as focus, and today is not a missed goal.',
  'focusGoal.restDayMinutes': '{minutes} min focused today',
  'focusGoal.offTitle': 'No daily goal',
  'focusGoal.offBody':
    'Set a goal to see today\u2019s progress and how many focus blocks are still left.',
  'focusGoal.weekHeading': 'This week',
  'focusGoal.weekSummary': '{met} of {days} days met · {minutes} of {goal} min',
  'focusGoal.weekRest': 'Rest',
  'focusGoal.weekAhead': 'Ahead',
  'focusGoal.weekMet': 'Met',
  'focusGoal.weekMissed': 'Missed',
  'focusGoal.weekToday': 'Today',
  'focusGoal.formHeading': 'Your goal',
  'focusGoal.consequence':
    'Every focus session is measured against these minutes, and today\'s progress above is that measurement.',
  'focusGoal.deviceNote':
    'The goal is kept on this device only. Another device keeps its own goal, so the two can differ.',
  'focusGoal.fieldDaily': 'Focused minutes a day',
  'focusGoal.fieldBlock': 'Block length, minutes',
  'focusGoal.fieldRestDays': 'Rest days',
  'focusGoal.hintDaily': '{min} to {max}. Set {off} to turn the goal off.',
  'focusGoal.hintBlock': '{min} to {max}.',
  'focusGoal.save': 'Save goal',
  'focusGoal.saved': 'Saved',
  'focusGoal.invalidDaily': 'Enter a whole number of minutes from {min} to {max}.',
  'focusGoal.invalidBlock': 'Enter a whole number of minutes from {min} to {max}.',
  'focusGoal.errorTitle': 'Could not read your goal',
  'focusGoal.errorBody':
    'The numbers on this screen come from your session records. Nothing was changed.',
  'focusGoal.retry': 'Try again',
  'focusGoal.loading': 'Reading your sessions\u2026',
  'focusGoal.openTimer': 'Open the timer',
  'focusGoal.dayCell': '{day}: {minutes} of {goal} min',
  'focusGoal.dayCellRest': '{day}: rest day',
  'focusGoal.dayCellOff': '{day}: no goal',
  'focusGoal.goalOffShort': 'off',
}

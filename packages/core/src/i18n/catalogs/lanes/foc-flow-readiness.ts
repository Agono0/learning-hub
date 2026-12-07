/**
 * The flow-readiness card on /focus (#5812): its own sentences, and the four zone recommendations.
 *
 * The four `flow.zone.<zone>.recommendation` values are the sentences `evaluateFlowState` returns
 * from `@learning-hub/core/flow`, word for word. `apps/web/tests/flow-readiness-drift.test.ts`
 * evaluates each zone and compares the result to these values, so a change to core's sentence fails
 * a test here instead of reaching an Arabic reader as a stale translation.
 */
export const en: Record<string, string> = {
  'flow.title': 'Flow readiness',
  'flow.focusMinutes.label': 'Focus minutes this block',
  'flow.focusMinutes.aria': 'Focus minutes',
  'flow.accuracy.label': 'Last stretch accuracy',
  'flow.accuracy.aria': 'Accuracy percent',
  'flow.notStated': 'not stated',
  'flow.minutesValue': '{minutes} min',
  'flow.percentValue': '{percent}%',
  'flow.handSet': 'Based on the values in these sliders, not on measured review data.',
  'flow.nothingMeasured':
    'Nothing measured yet. State the two values above and this card will assess the block; until then it prints no zone, no score and no recommendation.',
  'flow.loadFailed': 'Flow assessment failed to load - check the connection and retry.',
  'flow.phase': 'Ultradian phase:',
  'flow.remaining': '{minutes} min left in block',
  'flow.suggested': 'Suggested:',
  'flow.ratio': '(challenge-skill ratio {ratio})',
  'flow.gradeStrain': 'Grade strain {strain}/{max}',
  'flow.zone.flow': 'flow',
  'flow.zone.boredom': 'boredom',
  'flow.zone.anxiety': 'anxiety',
  'flow.zone.fatigue': 'fatigue',
  'flow.phase.peak_focus': 'peak focus',
  'flow.phase.sustained_effort': 'sustained effort',
  'flow.phase.restorative_break_due': 'restorative break due',
  'flow.action.continue': 'continue',
  'flow.action.increase_difficulty': 'increase difficulty',
  'flow.action.ease_difficulty': 'ease difficulty',
  'flow.action.take_rest': 'take rest',
  'flow.zone.flow.recommendation':
    'Optimal challenge-skill equilibrium detected. Cognitive engagement is in high-retention flow.',
  'flow.zone.boredom.recommendation':
    'High accuracy and rapid recall indicate mastery. Ramp up difficulty tier, activate speed drill, or test recall synthesis.',
  'flow.zone.anxiety.recommendation':
    'Challenge is currently outpacing retrieval confidence. Step down drill speed or review foundational flashcards.',
  'flow.zone.fatigue.recommendation':
    'Ultradian limit approached. Working memory capacity is saturating; a 15-minute rest will consolidate learning.',
}

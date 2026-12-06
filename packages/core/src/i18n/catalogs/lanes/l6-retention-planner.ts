/**
 * Message keys for the retention planner (spec 12 retention model surfaces): the coverage sentence
 * that says what the model left out and why, the assumption block's card line, and its scheduler
 * call line. Every count arrives as a number and every noun that inflects is a plural block, because
 * Arabic has six categories and English has two.
 *
 * Add this lane's keys here, in both locales, and nowhere else: the Arabic map is in
 * l6-retention-planner.ar.ts.
 */
export const en: Record<string, string> = {
  'l6.retention.apply.coverage':
    'This is a global setting only. Cards in decks that have their own retention or weights are left out of the model ({excluded, plural, one {# card} other {# cards}}), because the global setting does not govern them and this change will not touch those decks. The number is based on {eligible, plural, one {# Review-state card} other {# Review-state cards}}; {new} new, {learning} learning, {relearning} relearning and {suspended} suspended cards are not in it.',
  'l6.retention.assume.cards':
    '**Cards**: simulated {simulated, plural, one {# card} other {# cards}} of {eligible, plural, one {# eligible Review-state card} other {# eligible Review-state cards}} ({selection}). Not included: {excludedNew} new, {excludedLearning} learning, {excludedRelearning} relearning, {excludedSuspended} suspended, and {excludedOwnSettings} in decks with their own retention or weights (the global setting does not govern them).',
  'l6.retention.assume.calls':
    '**Scheduler calls**: {schedulerCalls, plural, one {# call} other {# calls}} made, limit {maxCalls, plural, one {# call} other {# calls}}.',

  // ---- Retention apply panel ----
  'l6.retention.apply.toggle': 'Apply (optional)',
  'l6.retention.apply.what':
    'Changes the global desired retention only, which affects how future intervals are calculated. Cards already scheduled keep their due dates until their next review. A deck with its own override keeps that override. A learner-profile preset can set this value again later, and its saved snapshot will not match. Nothing here reschedules cards or touches weights.',
  'l6.retention.apply.off':
    'Apply is off: the collection is larger than the read limit, so the model did not see every card.',
  'l6.retention.apply.atomicity':
    'Before writing, this page rereads the setting and checks that your cards, weights and retention are unchanged. Those checks and the write are separate requests, not one atomic step, so a change made at the same moment elsewhere can still slip through. Restore works the same way. The saved restore record lives in this browser only and stays until you restore or the setting is changed by something else.',
  'l6.retention.apply.globalNow': 'Global retention now:',
  'l6.retention.apply.changed':
    'The setting changed because of this apply. Run the model again to get another recommendation from the new setting.',
  'l6.retention.apply.confirm': 'Confirm and apply',
  'l6.retention.apply.confirmLabel': 'Confirm change',
}

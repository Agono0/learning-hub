/**
 * Message keys owned by the focus wiring unit (spec 08 files 16, 25, 27, 26): the break rhythm,
 * the wrap-up, the start summary and the session notes, where the panels now render from the core
 * rule modules. Add this lane's keys here, in both locales, and nowhere else. Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'c4c.end.startBreakMinutes': 'Start a {n} min break',
  // AMB-1605 rule 2: the wrap-up says what happened instead of claiming the session finished.
  // The wording is end/interrupted-end.ts `wrapUpWording`'s answer; these are its words.
  'c4c.wrapup.complete': 'Session complete.',
  'c4c.wrapup.interrupted': 'This session was interrupted.',
}

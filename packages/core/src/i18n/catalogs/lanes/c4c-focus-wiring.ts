/**
 * Message keys owned by the focus wiring unit (spec 08 files 16, 25, 27, 26): the break rhythm,
 * the wrap-up, the start summary and the session notes, where the panels now render from the core
 * rule modules. Add this lane's keys here, in both locales, and nowhere else. Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'c4c.end.startBreakMinutes':
    'Start a {n, plural, zero {no min} one {# min} two {# min} few {# min} many {# min} other {# min}} break',
  'c4c.end.interrupted': 'This session was interrupted.',
  'c4c.end.complete': 'Session complete.',
  'c4c.end.repeatNote':
    'Sessions have been interrupted a few times today. Power settings on this device may help.',
}

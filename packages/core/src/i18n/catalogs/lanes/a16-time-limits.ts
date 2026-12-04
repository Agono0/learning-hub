/**
 * Message keys owned by spec 16.59 TMP-002 (the warning before a session ends). Add this lane's keys
 * here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'time.session.warning':
    'Your session ends in {count, plural, one {# minute} other {# minutes}}. Continue to stay signed in.',
  'time.session.expired': 'You were signed out. Your draft was kept.',
  'time.session.continue': 'Continue',
}

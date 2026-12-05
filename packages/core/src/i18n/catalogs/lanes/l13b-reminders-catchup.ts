/**
 * Message keys for the reminder catch-up surface (spec 13 RMD-005, spec 36 NTF-005).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l13b.catchup.title': 'While you were away',
  'l13b.catchup.count':
    '{count, plural, =0 {No reminders came due} one {{countText} reminder came due} other {{countText} reminders came due}}',
  'l13b.catchup.hint':
    'These came due while the app was closed. Nothing was re-sent to your device: this list is the only place they show.',
  'l13b.catchup.gotIt': 'Got it',
  'l13b.catchup.dismiss': 'Dismiss',
  'l13b.catchup.due': 'Was due {when}',
  'l13b.catchup.timeCritical': 'Time-critical',
  'l13b.catchup.failed': 'That dismiss did not save. Try again.',
  'l13b.catchup.taskPrefix': 'Task reminder:',
}

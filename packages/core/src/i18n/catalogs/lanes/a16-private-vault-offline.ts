/**
 * Message keys owned by lane A16 for the private vault with no service (spec 27.44 and its
 * neighbours). Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'secrets.offline.state': 'You are offline. Last synced {when}.',
  'secrets.offline.dayLong': 'This device has not synced in a day. Last synced {when}.',
  'secrets.offline.mayHaveChanged': 'This may have changed since {when}.',
  'secrets.offline.rotationPending': 'This item is waiting on a key rotation.',
  'secrets.offline.needsConnection': 'Connect to open this item.',
  'secrets.offline.deviceStatusUnknown':
    'This device is unknown to Secrets until it reconnects.',
  'secrets.queue.unsent': 'Not sent yet.',
  'secrets.error.network': 'No connection. Your changes are safe on this device.',
  'secrets.error.service': 'The service is not responding. Try again in a moment.',
  'secrets.error.refused': 'The service refused this request. Contact support.',
  'secrets.status.serviceTrouble': 'Some Secrets features may be slow right now.',
  'secrets.resume.done': 'Back online. Everything is synced.',
  'secrets.ceremony.incomplete': 'Setting up your secrets was interrupted. Try again.',
}

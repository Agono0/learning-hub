/**
 * Message keys owned by lane A16 for the private vault with no service (spec 27.44 and its
 * neighbours). Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privatevault.offline.state': 'You are offline. Last synced {when}.',
  'privatevault.offline.dayLong': 'This device has not synced in a day. Last synced {when}.',
  'privatevault.offline.mayHaveChanged': 'This may have changed since {when}.',
  'privatevault.offline.rotationPending': 'This item is waiting on a key rotation.',
  'privatevault.offline.needsConnection': 'Connect to open this item.',
  'privatevault.offline.deviceStatusUnknown':
    'This device is unknown to Secrets until it reconnects.',
  'privatevault.queue.unsent': 'Not sent yet.',
  'privatevault.error.network': 'No connection. Your changes are safe on this device.',
  'privatevault.error.service': 'The service is not responding. Try again in a moment.',
  'privatevault.error.refused': 'The service refused this request. Contact support.',
  'privatevault.status.serviceTrouble': 'Some Secrets features may be slow right now.',
  'privatevault.resume.done': 'Back online. Everything is synced.',
  'privatevault.ceremony.incomplete': 'Setting up your secrets was interrupted. Try again.',
}

/**
 * Message keys owned by slice S4-S56: the one line /settings/developer shows now that personal API
 * tokens are gone (they authenticated nothing). Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  's56.dev.title': 'Developer',
  's56.dev.subtitle':
    'Keys, inbound endpoints and the diagnostics this workspace exposes to other services.',
  's56.dev.keys.note':
    'Personal API tokens were removed: they never signed a request in. Keys for automations and outgoing webhooks are made on the automations screen.',
  's56.dev.keys.link': 'Open automations keys',
}

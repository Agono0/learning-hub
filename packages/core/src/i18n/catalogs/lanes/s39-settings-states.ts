/**
 * Message keys owned by slice S39 for the settings screens that printed English in Arabic mode:
 * the security policy panel (strings that came from core as plain English) and the performance
 * card on the developer page. Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  's39.sec.state.grace': 'grace',
  's39.sec.state.enforcing': 'enforcing',
  's39.sec.graceLine':
    '{count, plural, one {# member still needs} other {# members still need}} a second factor. The grace period ends on {date}.',
  's39.sec.enforcingLine':
    '{count, plural, one {# member still has} other {# members still have}} no second factor and cannot reach this workspace.',
  's39.sec.lostFactor':
    'Recover your account through account recovery. Break-glass access is for a workspace locked out of itself, not for a lost phone.',
  's39.sec.limit.phish': 'A password policy cannot stop a phished password; two-factor can.',
  's39.sec.limit.composition':
    'Composition rules are not offered because they push people toward predictable patterns.',
  's39.dev.capCount': '{count, plural, one {# ability} other {# abilities}}',
  's39.dev.perf.title': 'Performance',
  's39.dev.perf.body':
    'What this page downloaded, its budget, and what loads before you ask for it.',
}

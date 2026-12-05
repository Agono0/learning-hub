/**
 * Message keys owned by the focus plan suggestion line (spec 08 file 18, AMB-1803, F18). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'focStrip.suggestion.line': 'Try {minutes} min on {task}',
  'focStrip.suggestion.basis':
    'Based on your last {count, plural, one {session} other {# sessions}} around this hour',
  'focStrip.suggestion.accept': 'Use this',
  'focStrip.suggestion.ignore': 'Not now',
}

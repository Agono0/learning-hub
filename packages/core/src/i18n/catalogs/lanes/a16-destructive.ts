/**
 * Message keys owned by spec 16.55 (confirmations and destructive actions). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'destructive.confirm.button': '{verb} {noun}',
  'destructive.confirm.buttonCount': '{verb} {count} {noun}',
  'destructive.confirm.cancel': 'Cancel',
  'destructive.bulk.summary':
    '{count, plural, zero {nothing} one {# item} two {# items} few {# items} many {# items} other {# items}} selected',
  'destructive.bulk.overLimit':
    '{count, plural, zero {nothing} one {# item} two {# items} few {# items} many {# items} other {# items}} selected. Do this in groups of {limit} or fewer.',
  'destructive.bulk.progress': '{done} of {total}',
}

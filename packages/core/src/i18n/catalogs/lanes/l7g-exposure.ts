/**
 * Message keys owned by lane 7g for the ambient exposure ledger (spec 18.76 EXL-001 to EXL-003).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7g.exposure.unsplit':
    'This text is in a script that is not split into words, so coverage is not shown',
  'l7g.exposure.tooShort':
    'Coverage needs at least {n, plural, zero {no words} one {# word} two {# words} few {# words} many {# words} other {# words}}. This text has {have, plural, zero {no words} one {# word} two {# words} few {# words} many {# words} other {# words}}.',
  'l7g.exposure.zoneWithPercent': '{zone} at {percent} percent known',
  'l7g.exposure.knownSeen': 'Met often enough to count as seen',
  'l7g.exposure.knownLearned': 'Learned as a card',
}

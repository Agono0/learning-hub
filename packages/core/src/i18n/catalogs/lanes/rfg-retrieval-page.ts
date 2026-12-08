/**
 * Message keys owned by the retrieval forgetting page (spec 55, RFG-101 rule 4: a failed deck list is
 * visible to the user). Add this lane's keys here, in both locales, and nowhere else. Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'rfg.title': 'Retrieval Forgetting Guard',
  'rfg.subtitle':
    'Practising one card can push similar cards out of reach. Find them before they fade.',
  'rfg.deck.label': 'Deck',
  'rfg.deck.all': 'All decks',
  'rfg.decks.error': 'The deck list could not be loaded, so only All decks is available.',
  'rfg.decks.retry': 'Try the deck list again',
  'rfg.window.label': 'Look back',
  'rfg.window.days': '{count, plural, one {# day} other {# days}}',
  'rfg.save': 'Save this audit',
  'rfg.saved': 'Saved to history.',
  'rfg.actionError': 'The action could not be saved. Try again.',
  'rfg.summary':
    '{scanned, plural, one {# card scanned} other {# cards scanned}}, {clustered, plural, one {# competing group} other {# competing groups}}, mean risk {risk}.',
  'rfg.truncated':
    '{count, plural, one {Only the first # card was checked} other {Only the first # cards were checked}}. Pick a deck to check the rest.',
  'rfg.rescue.title': 'Rescue queue',
  'rfg.rescue.schedule': 'Rescue these cards',
  'rfg.rescue.moved': 'Moved {count} cards. {kept} were already due sooner.',
  'rfg.rescue.empty.title': 'Nothing to rescue',
  'rfg.rescue.empty.body': 'No card looks crowded out by its siblings.',
  'rfg.band.high': 'high',
  'rfg.band.watch': 'watch',
  'rfg.band.low': 'low',
  'rfg.probe.show': 'Reverse probe',
  'rfg.probe.hide': 'Hide probe',
  'rfg.dismiss': 'Dismiss',
  'rfg.restore': 'Restore',
  'rfg.member.recent': '{count, plural, one {# recent attempt} other {# recent attempts}}',
  'rfg.clusters.title': 'Competing groups',
  'rfg.clusters.empty': 'No groups of cards share a cue and differ in answer.',
  'rfg.clusters.sharedCue': 'Shared cue',
  'rfg.clusters.balance': 'balance {percent}',
  'rfg.history.title': 'Saved audits',
  'rfg.history.row': '{date}: {atRisk} high, {watch} watch, mean {mean}',
  'rfg.loading': 'Running the audit…',
  'rfg.card': 'Card {id}',
}

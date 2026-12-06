/**
 * Message keys owned by lane 11 for the weakness radar page (spec 46.06).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 *
 * What is not here: the card fronts, the contrast prompts, the deck names and the candidate
 * rationales. Those are written by the engine for the learner's own cards, so they stay in the
 * language they were generated in and travel through the page untouched.
 */
export const en: Record<string, string> = {
  'a11.weakness.title': 'Weakness Radar v2',
  'a11.weakness.subtitle.brief':
    'Semantic interference, forward topic decay forecasts, and atomic leech decomposition.',
  'a11.weakness.subtitle':
    'Semantic interference matrix, forward retention decay forecasting, and 1-click leech atomic decomposition.',
  'a11.weakness.loadFailedTitle': 'Failed to load weakness data',
  'a11.weakness.loadFailedBody': 'Could not connect to the memory analytics engine.',
  'a11.weakness.retry': 'Retry',
  'a11.weakness.stat.pairs': 'Confusion Pairs',
  'a11.weakness.stat.leeches': 'Active Leeches',
  'a11.weakness.stat.topics': 'Tracked Topics',
  'a11.weakness.stat.cards': 'Total Cards',
  'a11.weakness.tabs.label': 'Weakness Radar Sections',
  'a11.weakness.tab.pairs':
    'Confusion Pairs ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'a11.weakness.tab.forecast':
    'Retention Forecasts ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'a11.weakness.tab.leeches':
    'Leech Decomposer ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'a11.weakness.pairs.calloutTitle': 'Semantic Interference (Underwood 1957)',
  'a11.weakness.pairs.calloutBody':
    'When two similar concepts are reviewed in close temporal proximity, the memory traces interfere. The radar detects card pairs where failing Card A significantly correlates with failing Card B.',
  'a11.weakness.pairs.emptyTitle': 'No confusion pairs detected',
  'a11.weakness.pairs.emptyBody':
    'Keep reviewing cards! When sequential failures cluster around related cards, the radar will highlight interference pairs here.',
  'a11.weakness.pairs.lapses':
    '{count, plural, one {# co-occurring lapse} other {# co-occurring lapses}}',
  'a11.weakness.pairs.probability': 'Interference Probability: {percent}%',
  'a11.weakness.pairs.cardA': 'Card A (#{id})',
  'a11.weakness.pairs.cardB': 'Card B (#{id})',
  'a11.weakness.pairs.contrastCue': 'Contrast Drill Cue:',
  'a11.weakness.forecast.calloutTitle': 'FSRS Retrievability Decay Trajectory',
  'a11.weakness.forecast.calloutBody':
    'Projects forward memory retrievability R(t) = (1 + factor * t / S)^(-0.5) over {d7}, {d14}, and {d30} days if no reviews take place. Use this to prioritize decks before retention drops below 80%.',
  'a11.weakness.forecast.emptyTitle': 'No topics available',
  'a11.weakness.forecast.emptyBody':
    'Create decks or import courses to view topic retention trajectories.',
  'a11.weakness.forecast.dueNow': '{count} due now',
  'a11.weakness.forecast.currentRetention': 'Current Retention:',
  'a11.weakness.forecast.inDays': 'In {days} Days',
  'a11.weakness.forecast.reviewDeck': 'Review Deck',
  'a11.weakness.leeches.calloutTitle': "Wozniak's Rule 1: Minimum Information Principle",
  'a11.weakness.leeches.calloutBody':
    'Leeches occur when cards encode multiple facts simultaneously or lack clear retrieval cues. The decomposer breaks complex cards into single-fact atomic cards to eliminate cognitive bottlenecks.',
  'a11.weakness.leeches.emptyTitle': 'No leeches found',
  'a11.weakness.leeches.emptyBody':
    'None of your cards have reached {lapses, plural, one {# lapse} other {# lapses}}. Great retention!',
  'a11.weakness.leeches.card': 'Leech Card #{id} · {lapses} Lapses',
  'a11.weakness.leeches.ladderTitle': 'Generate 4-tier ladder',
  'a11.weakness.leeches.ladder': 'Ladder',
  'a11.weakness.leeches.dualCodeTitle': 'Create visual anchor sketch',
  'a11.weakness.leeches.dualCode': 'Dual-Code',
  'a11.weakness.leeches.decomposed': 'Decomposed',
  'a11.weakness.leeches.applySplit': 'Apply Split ({count} Cards)',
  'a11.weakness.leeches.overloaded': 'Overloaded Leech:',
  'a11.weakness.leeches.proposed': 'Proposed Atomic Replacements:',
  'a11.weakness.toast.decomposedTitle': 'Leech decomposed',
  'a11.weakness.toast.decomposedBody': 'Created {count} atomic flashcards in your deck.',
  'a11.weakness.toast.decomposeFailed': 'Failed to decompose card',
  'a11.weakness.toast.nothingNew':
    'Those cards already exist, so nothing was created and this card is unchanged.',
}

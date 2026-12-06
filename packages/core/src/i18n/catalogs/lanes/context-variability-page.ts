/**
 * Message keys for the Context Variability page (apps/web/app/context-variability/page.tsx). Add
 * this file's keys here, in both locales, and nowhere else.
 *
 * Left English on purpose: everything the server sends (the report headline, advice and caveats,
 * the reinstatement steps, the reason given for a card, the goal status word and the audit figures
 * it returns).
 */
export const en: Record<string, string> = {
  'contextVariability.title': 'Context Variability',
  'contextVariability.subtitle':
    'Memory is partly tied to where and when you learned it. Check whether yours travels.',
  'contextVariability.actionFailed': 'Action failed',
  'contextVariability.na': 'n/a',
  'contextVariability.studying.heading': 'Where are you studying?',
  'contextVariability.studying.at': 'Studying at',
  'contextVariability.studying.since': 'since {time} UTC.',
  'contextVariability.endSession': 'End session',
  'contextVariability.place': 'Place',
  'contextVariability.place.placeholder': 'library, home, cafe',
  'contextVariability.startSession': 'Start session',
  'contextVariability.audit.summary':
    '{reviews} reviews in {days} days, {inside}% inside a logged session, context spread {spread}%.',
  'contextVariability.transfer.heading': 'Home versus away',
  'contextVariability.transfer.insufficient':
    'Not enough cards reviewed both at home and elsewhere yet (needs 6 cards and 10 reviews each way).',
  'contextVariability.transfer.result':
    'At home {home}, away {away}. Gap {gap} (95% range {low} to {high}), over {cards} cards.',
  'contextVariability.transfer.inconclusive':
    'The range includes both no difference and a real one, so this is inconclusive.',
  'contextVariability.transfer.note':
    'Home means the place and time of day of the first two reviews of a card. Reviews outside a logged session are left out. The range resamples cards, but this is still observational: easier cards may simply be reviewed in easier places.',
  'contextVariability.rate.tooFew': 'too few to show',
  'contextVariability.rate.reviews': '{n} reviews',
  'contextVariability.rate.range': '{rate} ({low} to {high})',
  'contextVariability.byPlace': 'By place',
  'contextVariability.byTime': 'By time of day',
  'contextVariability.byDayType': 'Weekday or weekend',
  'contextVariability.byNoise': 'By noise',
  'contextVariability.bound.heading': 'Cards tied to one context',
  'contextVariability.bound.emptyTitle': 'No context-bound cards',
  'contextVariability.bound.emptyBody':
    'No card with four or more reviews has most of them in one place and time of day.',
  'contextVariability.bound.line': 'Card #{id}: {share}% of {reviews} reviews in {home}. {why}',
  'contextVariability.goals.heading': 'Where you must perform',
  'contextVariability.goals.empty':
    'Add the place and hours of an exam or a talk to see how familiar they are.',
  'contextVariability.goals.line':
    '{label}: {place}, {window} ({status}, {match}% of reviews match)',
  'contextVariability.goals.archive': 'Archive',
  'contextVariability.goals.more': 'About {n} more reviews there would make it familiar.',
  'contextVariability.goals.label': 'Label',
  'contextVariability.goals.fromHour': 'From hour',
  'contextVariability.goals.toHour': 'To hour',
  'contextVariability.goals.add': 'Add goal',
  'contextVariability.sessions.heading': 'Recent sessions',
  'contextVariability.sessions.line': '{time} UTC, {place}',
  'contextVariability.sessions.open': ' (open)',
  'contextVariability.loading': 'Loading…',
}

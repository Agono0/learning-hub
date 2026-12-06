/**
 * Message keys for the tutoring counter-proposal panel (spec SOC-402 rules 5 and 7). Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l9.counter.title': 'Suggest another time',
  'l9.counter.intro':
    'On a pending request, either side can suggest another start time and length. After two suggestions in a row the request ends and reads as expired.',
  'l9.counter.loading': 'Loading your requests',
  'l9.counter.error': 'Your requests did not load. Try again in a moment.',
  'l9.counter.empty': 'No pending requests.',
  'l9.counter.start': 'New start',
  'l9.counter.minutes': 'Length',
  'l9.counter.minutesValue': '{n} minutes',
  'l9.counter.send': 'Suggest this time',
  'l9.counter.accept': 'Accept their time',
  'l9.counter.theirs': 'Their suggestion: {when}, {n} minutes.',
  'l9.counter.mine': 'Your suggestion: {when}, {n} minutes. Waiting for a reply.',
  'l9.counter.sent': 'Suggestion sent.',
  'l9.counter.ended': 'Suggestion sent. That was the second in a row, so the request ended.',
  'l9.counter.accepted': 'Time accepted. The session is booked.',
  'l9.counter.err.notParty': 'This request is not yours.',
  'l9.counter.err.notPending': 'This request is no longer pending.',
  'l9.counter.err.expired': 'This request has expired.',
  'l9.counter.err.badTime': 'Pick a start time in the future.',
  'l9.counter.err.limit': 'Two suggestions in a row already ended this request.',
  'l9.counter.err.noOpenCounter': 'There is no suggestion to accept.',
  'l9.counter.err.ownCounter': 'You cannot accept your own suggestion.',
  'l9.counter.err.generic': 'That did not work. Nothing was changed.',
  'l9.statement.title': 'Before you ask a tutor',
  'l9.statement.selfDeclared':
    'What a tutor lists about themselves is self-declared. The app does not check it.',
  'l9.statement.noVerification':
    'The app does not verify qualifications or identity, and it shows no quality badge, rating or ranking.',
  'l9.statement.noPayment': 'No payment is taken here. Sessions have no price in the app.',
  'l9.statement.safeguarding':
    'The app cannot make a session safe. Use the report button in a session if something is wrong.',
  'l9.statement.paused':
    'New requests are paused until {until}. Three missed sessions inside {window} days pause them for {pause} days. You missed {count}. Cancelling in time never counts as missed.',
}

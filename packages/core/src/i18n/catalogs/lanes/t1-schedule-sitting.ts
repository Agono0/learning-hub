/**
 * Message keys owned by the schedule sitting card (T1, #4012).
 *
 * The sentences come from `packages/core/src/session-fatigue`, which used to hand the card an
 * assembled English paragraph. Core now sends a key and the numbers the sentence names, so a
 * reader's language can put the numbers where its own grammar wants them and pick its own plural
 * category. Add this lane's keys here, in both locales, and nowhere else. Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'sched.fatigue.caveat.pattern':
    'This is a pattern in your own reviews, not an experiment. If you save harder or newer cards for late in a session, that can look like tiredness.',
  'sched.fatigue.caveat.corrected':
    'The good-or-better rate is corrected for how often each card is usually answered correctly, but not for everything else (time of day, sleep, topic).',
  'sched.fatigue.caveat.heldout':
    'The drop is measured on reviews that were not used to find where it starts, so it is not inflated by picking the worst spot.',
  'sched.fatigue.caveat.truncated':
    'Too many reviews or sessions in scope: only the newest were used.',
  'sched.fatigue.caveat.skipped':
    '{count, plural, one {# review with an invalid time or rating was skipped.} other {# reviews with an invalid time or rating were skipped.}}',
  'sched.fatigue.headline.tooFew':
    '{count, plural, one {Only # session} other {Only # sessions}} of 15 or more reviews in the last {days, plural, one {# day} other {# days}}. Too few to say anything about fatigue.',
  'sched.fatigue.headline.fatigue':
    'The good-or-better rate falls by about {drop, plural, one {# point} other {# points}} after roughly {at, plural, one {# review} other {# reviews}} in a session.',
  'sched.fatigue.headline.steady':
    'No sign that your good-or-better rate falls inside your review sessions.',
  'sched.fatigue.headline.chance':
    'The good-or-better rate differs by {drop, plural, one {# point} other {# points}} after the best-looking cut-off, but the data cannot separate that from chance yet.',
  'sched.fatigue.advice.minutes':
    'That is about {minutes, plural, one {# minute} other {# minutes}} at your pace. Break for {breakMinutes, plural, one {# minute} other {# minutes}} or switch activity.',
  'sched.fatigue.advice.warmup':
    'The first few reviews of a session are weaker than the next ones. A short warm-up of easy cards may help.',
  'sched.fatigue.why.fatigue':
    'The good-or-better rate on held-out reviews is lower after about {at, plural, one {# review} other {# reviews}} in a session. Stop near there, take a break, then start a new session.',
  'sched.fatigue.why.steady':
    'No sign that your good-or-better rate falls inside your sessions. Keep your current session length.',
  'sched.fatigue.why.insufficient': 'Not enough sessions yet to say anything about fatigue.',
  'sched.fatigue.why.unclear':
    'The data cannot tell a drop from no drop yet. Keep reviewing and check again.',
  'sched.nextSession.unreadable':
    'The next-session answer came back and could not be read, so this card cannot say what your next sitting is.',
  'sched.nextSession.lookAgain': 'Look again',
}

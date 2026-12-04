/**
 * Message keys for the interference page (apps/web/app/interference/page.tsx) and the words one
 * pair puts on screen (apps/web/src/lib/interference-pair-copy.ts). Add this file's keys here, in
 * both locales, and nowhere else.
 *
 * Left English on purpose: everything the server sends (the report headline, advice and caveats,
 * each pair's advice and steps, the drill prompts, answers and contrast line).
 */
export const en: Record<string, string> = {
  'interference.title': 'Interference & Lookalikes',
  'interference.subtitle':
    'Cards that look alike compete when you try to recall them. Find them, then make them distinct.',
  'interference.loading': 'Loading…',
  'interference.loadWhat': 'the interference audit',
  'interference.saveFailed': 'The action could not be saved. Try again.',

  'interference.drill.heading': 'Drill, item {step} of {total}',
  'interference.drill.show': 'Show answer',
  'interference.drill.hadIt': 'I had it',
  'interference.drill.mixedUp': 'I mixed it up',

  'interference.summary.scanned': '{n, plural, one {# card} other {# cards}} compared.',
  'interference.summary.dismissed': '{n, plural, one {# pair} other {# pairs}} dismissed.',
  'interference.summary.confirmed': '{n, plural, one {# pair} other {# pairs}} confirmed.',

  'interference.empty.title': 'No lookalike pairs',
  'interference.empty.body': 'No two usable cards are close enough in wording to be flagged.',

  'interference.pair.heading': 'Cards #{a} and #{b}: {kind}',
  'interference.pair.band': '({band}, {severity})',
  'interference.band.high': 'high',
  'interference.band.watch': 'watch',
  'interference.band.low': 'low',
  'interference.status.confirmed': 'confirmed',
  'interference.status.dismissed': 'dismissed',
  'interference.pair.similarity':
    'Question similarity {cue}, answer similarity {target}. {evidence}',
  'interference.pair.drill': 'Drill this pair',
  'interference.pair.confirm': 'I do confuse these',
  'interference.pair.dismiss': 'Not a problem',
  'interference.pair.clear': 'Undo choice',

  'interference.drills.heading': 'Drills in the last {days, plural, one {# day} other {# days}}',
  'interference.drills.row':
    '#{a} and #{b}: {correct} of {total} right ({accuracy}) over {days, plural, one {# day} other {# days}}',

  'interference.kind.same-cue-different-target': 'Same question, different answers',
  'interference.kind.same-target-different-cue': 'Different questions, same answer',
  'interference.kind.lookalike': 'Look alike on both sides',
  'interference.kind.near-duplicate': 'Near duplicate',
  'interference.similarity.na': 'n/a',
  'interference.similarity.pct': '{n}%',
  'interference.evidence.interfering':
    'Fails {exposed} right after the other card versus {other} otherwise.',
  'interference.evidence.noSignal': 'Review history shows no extra failures after the lookalike.',
  'interference.evidence.insufficient': 'Not enough review history yet.',
}

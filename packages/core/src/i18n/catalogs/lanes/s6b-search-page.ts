/**
 * Message keys owned by the /search route's own chrome (the results frame).
 *
 * The page's results frame painted English literals: the loaded-count line glued
 * a number in front of a scope label that was itself read without a translator,
 * the capped-overview sentence, the group heading, the "done" badge, the untitled
 * fallback and the browsing-limit sentence.
 *
 * The count is a plural block, not a number joined to a noun: in Arabic the
 * number sits inside the sentence, and a glued "4 loaded results" also puts the
 * digit at the wrong end of an RTL paragraph. The capped overview takes its two
 * numbers as placeholders for the same reason.
 *
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'srch.results.count': '{count, plural, one {# loaded result} other {# loaded results}}',
  'srch.results.fallback': 'substring fallback (full-text search unavailable)',
  'srch.results.loading': 'loading…',
  'srch.results.capped':
    'Capped overview: up to {hits} knowledge hits plus {tasks} tasks, grouped by scope. Pick a scope, or use See all, to reach the matches this overview leaves out.',
  'srch.results.limit':
    'You reached the browsing limit. Narrow the query to find more specific records.',
  'srch.tasks.heading': 'Tasks',
  'srch.hit.done': 'done',
  'srch.hit.untitled': '(untitled)',
}

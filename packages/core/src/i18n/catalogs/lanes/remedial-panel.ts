/**
 * Message keys for the prerequisite-check panel on /curriculum (RemedialPanel, spec 16.89 RMP-002
 * and RMP-003) and the search page's tips strip. Add this file's keys here, in both locales, and
 * nowhere else. The panel is what a learner meets after getting something wrong, so it speaks the
 * interface language like everything around it.
 *
 * Count messages carry all six Arabic plural categories (zero, one, two, few, many, other).
 */
export const en: Record<string, string> = {
  'curriculum.remedial.title': 'Prerequisite check',
  'curriculum.remedial.intro':
    'The knowledge graph can pause a concept whose prerequisites are still weak — better 3 days on a foundation than 3 weeks re-learning a collapsed floor.',
  'curriculum.remedial.conceptLabel': 'Concept to check',
  'curriculum.remedial.choose': 'Choose a concept…',
  'curriculum.remedial.empty':
    'Import a curriculum to enable prerequisite checks — the graph builds from course units.',
  'curriculum.remedial.failed': 'Check failed.',
  'curriculum.remedial.retry': 'Retry',
  'curriculum.remedial.continue': 'Continue anyway',
  'curriculum.remedial.chose': 'You chose to continue anyway.',
  'curriculum.remedial.weak': 'Weak prerequisite: {name} ({mastery}).',
  'curriculum.remedial.undo': 'Undo',
  'curriculum.remedial.announce':
    'Continuing anyway. The pause is hidden for this concept for {hours, plural, one {# hour} other {# hours}}.',
  'curriculum.remedial.noData': 'no data',
  'curriculum.remedial.pause': 'Pause recommended',
  'curriculum.remedial.clear': 'Clear to proceed',
  'curriculum.remedial.partial':
    'Clear on {withData} of {total} ({noData, plural, one {# has no data} other {# have no data}})',
  'curriculum.remedial.attempts': '{count, plural, one {# attempt} other {# attempts}}',
  'curriculum.remedial.hidden':
    '{hours, plural, one {Hidden for another hour.} other {Hidden for another # hours.}}',
  'curriculum.remedial.noPrereqs':
    'No prerequisites registered for this concept. Add edges in the DAG builder first.',
  'curriculum.remedial.noMastery':
    'No mastery data yet for these prerequisites. Verdicts need practice data.',
  'curriculum.remedial.belowBar':
    'Prerequisite "{title}" mastery ({mastery}%) is below required {required}%.',
  'curriculum.remedial.lapses':
    'Prerequisite "{title}" has {count, plural, one {# recent lapse} other {# recent lapses}}. Refresh this foundation before continuing.',
  'search.tips.heading': 'Search tips — {title}',
}

/**
 * Message keys owned by lane A4: the local graph filter bar (spec 05.47
 * KNW-602). Both locales live here and nowhere else; keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts). Every label is a word,
 * never a glyph, so the bar reads the same in both directions.
 */
export const en: Record<string, string> = {
  'graph.local.filter.title': 'Filter this graph',
  'graph.local.filter.tag': 'Tag',
  'graph.local.filter.tag.placeholder': 'Filter by tag',
  'graph.local.filter.type': 'Type',
  'graph.local.filter.type.doc': 'Note',
  'graph.local.filter.type.database': 'Database',
  'graph.local.filter.type.row': 'Row',
  'graph.local.filter.type.layout': 'Layout',
  'graph.local.filter.type.template': 'Template',
  'graph.local.filter.from': 'Updated on or after',
  'graph.local.filter.to': 'Updated on or before',
  'graph.local.filter.matchCount':
    '{matched} of {total, plural, zero {no notes match} one {# note matches} two {# notes match} few {# notes match} many {# notes match} other {# notes match}}',
  'graph.local.filter.dimmed': 'The other notes stay on the graph, dimmed.',
  'graph.local.filter.none': 'No note around this one matches the filter.',
  'graph.local.filter.pin': 'Keep this filter when I open another note',
  'graph.local.filter.pinned': 'Filter kept across notes',
  'graph.local.filter.reset': 'Clear filter',
  'graph.local.filter.invalidTag': 'That tag is empty or too long.',
  'graph.local.filter.invalidType': 'That page type does not exist.',
  'graph.local.filter.invalidDate': 'Enter a date as year-month-day, such as 2026-01-31.',
  'graph.local.filter.emptyRange': 'The start date is after the end date, so nothing can match.',
  'graph.local.filter.tooManyTags': 'That is more tags than the filter takes. Remove one first.',
  'graph.local.filter.tooManyTypes': 'That is more types than the filter takes. Remove one first.',
}

/**
 * Message keys owned by the glossary and its reader surfaces (spec 18.57, TXM-001 to TXM-008). Add
 * this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'terms.title': 'Glossary',
  'terms.subtitle': 'The words this workspace keeps, with the definition you wrote.',
  'terms.loading': 'Loading the glossary…',
  'terms.error': 'The glossary could not be loaded.',
  'terms.retry': 'Try again',
  'terms.empty': 'No terms yet',
  'terms.empty.hint': 'Select a word while reading and add it here with your own definition.',
  'terms.filtered-empty': 'No term matches these filters',
  'terms.filtered-empty.hint': 'Clear the search or the filters to see every term again.',
  'terms.clear-filters': 'Clear filters',
  'terms.search': 'Search terms',
  'terms.search.placeholder': 'Search a term or its definition',
  'terms.filter.document': 'Document',
  'terms.filter.course': 'Course',
  'terms.filter.tag': 'Tag',
  'terms.count':
    '{count, plural, zero {no terms} one {# term} two {# terms} few {# terms} many {# terms} other {# terms}}',
  'terms.count.one': '1 term',
  'terms.add': 'Add a term',
  'terms.add.term': 'Term',
  'terms.add.definition': 'Definition',
  'terms.add.save': 'Save term',
  'terms.added': 'Term added.',
  'terms.exists': 'That term is already in this document; its definition was kept.',
  'terms.saved': 'Saved.',
  'terms.delete': 'Delete term',
  'terms.delete.confirmTitle': 'Delete this term?',
  'terms.delete.confirmBody':
    'Its definition and the links that point at it are removed. There is no undo.',
  'terms.delete.confirmAction': 'Delete the term',
  'terms.deleted': 'Term deleted, and the links that pointed at it are gone.',
  'terms.linked': 'Linked both ways.',
  'terms.link.refused.self': 'A term cannot link to itself.',
  'terms.link.refused.missing': 'One of those terms is gone.',
  'terms.definition.none': 'No definition yet.',
  'terms.tags.none': 'No tags.',
}

/**
 * Glossary keys added by section 6 slice I (spec 18.57, TXM-002 to TXM-007): the three views of the
 * glossary, a term becoming a review card, the CSV round trip, the merged course glossary and the
 * dictionary lookup with its fallback. Kept beside `l18-terms-glossary.ts` and registered by the
 * section's shared-edit commit, so this slice never touches the catalog aggregators.
 */
export const en: Record<string, string> = {
  'terms.tabs.label': 'Glossary views',
  'terms.tab.terms': 'Terms',
  'terms.tab.course': 'Course glossary',
  'terms.tab.lookup': 'Look up a word',
  'terms.card.make': 'Make a card',
  'terms.card.made':
    '{count, plural, one {1 card added to {deck}.} other {# cards added to {deck}.}}',
  'terms.card.exists': 'That term already has a card, so nothing was added twice.',
  'terms.card.refused': 'A term with no definition cannot become a card. Add a definition first.',
  'terms.card.error': 'The card could not be made.',
  'terms.csv.export': 'Export CSV',
  'terms.csv.import': 'Import CSV',
  'terms.csv.import.hint':
    'A CSV whose first column is the term. A header row is skipped, and a row with no term is reported by its row number.',
  'terms.csv.imported': '{added} added, {existing} already there, {errors} rows could not be read.',
  'terms.course.pick': 'Course',
  'terms.course.empty': 'No term names this course yet',
  'terms.course.empty.hint':
    'A course glossary collects the terms of every document attached to the course.',
  'terms.course.conflict': 'Two definitions',
  'terms.course.sources': 'Sources',
  'terms.course.count':
    '{count, plural, one {# entry} other {# entries}}, {conflicts} with more than one definition',
  'terms.lookup.title': 'Look up a word',
  'terms.lookup.placeholder': 'A word from your glossary',
  'terms.lookup.action': 'Look up',
  'terms.lookup.fallback':
    'The platform has no dictionary for this language yet, so there is nothing to look up here.',
  'terms.lookup.none': 'No term in this glossary matches that word.',
  'terms.lookup.found': 'From your glossary',
}

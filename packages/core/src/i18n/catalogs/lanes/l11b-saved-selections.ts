/**
 * Message keys owned by lane 11b for saved custom selections (spec 10.111 FDK-001, FDK-002).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.selection.title': 'Saved selections',
  'l11b.selection.explain':
    'A saved selection keeps the filters, not the cards. Opening it picks again from whatever matches now, and no card moves.',
  'l11b.selection.name': 'Name this selection',
  'l11b.selection.namePlaceholder': 'due verbs, up to 30',
  'l11b.selection.save': 'Save selection',
  'l11b.selection.saved': 'Saved.',
  'l11b.selection.saveErr': 'That name is taken, or the selection was not saved.',
  'l11b.selection.previewFirst': 'Preview a selection first, then name and save it here.',
  'l11b.selection.none': 'Nothing saved yet.',
  'l11b.selection.run': 'Open',
  'l11b.selection.delete': 'Delete',
  'l11b.selection.deleteTitle': 'Delete "{name}"?',
  'l11b.selection.cancel': 'Cancel',
  'l11b.selection.empty':
    '"{name}" matches no cards now. Edit its filters or delete it; nothing was opened.',
  'l11b.selection.runErr': 'That selection could not be opened.',
  'l11b.selection.part.states': '{states} cards',
  'l11b.selection.part.tags': 'tagged {tags}',
  'l11b.selection.part.decks': 'in {count} decks',
  'l11b.selection.part.allDecks': 'all decks',
  'l11b.selection.part.minLapses': 'at least {count} lapses',
  'l11b.selection.part.recall': 'recall below {value}',
  'l11b.selection.part.dueBy':
    'due within {days, plural, zero {no days} one {# day} two {# days} few {# days} many {# days} other {# days}}',
  'l11b.selection.part.limit': 'up to {count}',
  'l11b.selection.part.sort': 'ordered by {sort}',
}

/**
 * Lane A18: the reader outline (spec area 48, OTL-001 to OTL-007). The empty
 * state, the guessed label, the note counts and the jump announcements.
 */
export const en: Record<string, string> = {
  'outline.empty': 'This document has no contents. Headings will show here if it has any.',
  'outline.guessed': 'These titles were guessed from the type sizes. Rename one to keep it.',
  'outline.truncated':
    'Showing the first {count, plural, zero {no entries} one {# entry} two {# entries} few {# entries} many {# entries} other {# entries}}.',
  'outline.pane.title': 'Contents',
  'outline.pane.expand': 'Open section',
  'outline.pane.collapse': 'Close section',
  'outline.search.empty': 'No section matches this search.',
  'outline.search.count': '{count, plural, one {# section} other {# sections}}',
  'outline.notes.count': '{count, plural, one {# note} other {# notes}}',
  'outline.notes.none': 'No notes in this section.',
  'outline.notes.title': 'Sections with notes',
  'outline.progress.label': '{percent} percent read',
  'outline.progress.hidden': 'Progress hidden',
  'outline.jump.next': 'Next section',
  'outline.jump.previous': 'Previous section',
  'outline.jump.start': 'Start of the document, {title}',
  'outline.jump.end': 'End of the document, {title}',
  'outline.jump.section': 'Section, {title}',
}

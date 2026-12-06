/**
 * Message keys owned by lane a16 for keyboard first workflows (spec 16.66, KLM-001 to KLM-008).
 * Add this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so
 * parallel PRs never conflict on the catalog. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'klm.flow.capture.open': 'Open capture',
  'klm.flow.capture.type': 'Type the note',
  'klm.flow.capture.save': 'Save the note',
  'klm.flow.file.open': 'Open the switcher',
  'klm.flow.file.pick': 'Move to the deck',
  'klm.flow.file.confirm': 'File it',
  'klm.flow.read.next': 'Next page',
  'klm.flow.read.marks': 'Mark this passage',
  'klm.flow.read.exit': 'Leave reading',
  'klm.flow.annotate.select': 'Select text',
  'klm.flow.annotate.note': 'Add a note',
  'klm.flow.annotate.save': 'Save the note',
  'klm.flow.review.show': 'Show the answer',
  'klm.flow.review.grade': 'Grade the card',
  'klm.flow.review.undo': 'Undo the grade',
  'klm.list.selected':
    '{count, plural, zero {none selected} one {# selected} two {# selected} few {# selected} many {# selected} other {# selected}}',
  'klm.list.allSelected': 'All {count} selected',
  'klm.list.cleared': 'Selection cleared',
  'klm.list.bulkMenu': 'Bulk actions',
  'klm.list.bulkMenuEmpty': 'Select something first',
  'klm.vim.down': 'Move down',
  'klm.vim.up': 'Move up',
  'klm.vim.left': 'Back',
  'klm.vim.right': 'Forward',
  'klm.vim.first': 'First row',
  'klm.vim.last': 'Last row',
  'klm.vim.toggle': 'Select this row',
  'klm.vim.delete': 'Delete the selection',
  'klm.vim.search': 'Search',
  'klm.focus.fallback': 'Focus moved to the start of the page',
  'klm.telemetry.never': 'Keystrokes are never recorded. There is nothing to switch off.',
}

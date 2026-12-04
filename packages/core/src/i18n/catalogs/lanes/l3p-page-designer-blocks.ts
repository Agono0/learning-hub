/**
 * Message keys owned by the page designer's block surface (spec 06.01, DSG-11700, DSG-13900..13904,
 * DSG-14000..14002, DSG-14100..14101, DSG-15100..15104, DSG-15400..15402, DSG-15500..15504).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'designer.kind.hint': 'Add a block of this kind',
  'designer.kind.paragraph': 'Text',
  'designer.kind.heading': 'Heading',
  'designer.kind.bulleted_list_item': 'Bulleted list',
  'designer.kind.numbered_list_item': 'Numbered list',
  'designer.kind.to_do': 'Task',
  'designer.kind.toggle': 'Toggle',
  'designer.kind.quote': 'Quote',
  'designer.kind.callout': 'Callout',
  'designer.kind.code': 'Code',
  'designer.kind.divider': 'Divider',
  'designer.kind.equation': 'Equation',
  'designer.kind.checklist': 'Checklist',
  'designer.kind.image': 'Image',
  'designer.kind.table': 'Table',
  'designer.kind.flashcard': 'Flashcards',
  'designer.kind.counter': 'Counter',
  'designer.kind.steps': 'Steps',
  'designer.kind.date': 'Date',
  'designer.kind.links': 'Link list',
  'designer.move.blockName': 'block',
  'designer.find.open': 'Find in page',
  'designer.find.results': '{count} matches',
  'designer.hidden.hideShort': 'Hide',
  'designer.pinned.short': 'Pin',
  'designer.blocks.deleteShort': 'Delete',
  'designer.cover.address': 'Picture address for the cover',
  'designer.selection.delete': 'Delete selected',
  'designer.selection.count': '{count} selected',
  'designer.outline.title': 'Outline',
  'designer.footnotes.title': 'Footnotes',
  'designer.print.button': 'Print this page',
  'vault.pickWorkspace': 'Pick a workspace first',
  'designer.pick.title': 'Page designer',
  'designer.pick.body':
    'The designer draws one page of a workspace. Choose a workspace to open its pages.',
}

/**
 * Message keys owned by lane A16 for conversion fidelity (spec 17.09). Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.conversion.loss.link': 'links kept as text only',
  'capture.conversion.loss.image': 'images not saved',
  'capture.conversion.loss.table': 'tables flattened',
  'capture.conversion.loss.tableHeaderGuess': 'tables that had to guess their header',
  'capture.conversion.loss.tableSpan': 'merged cells repeated',
  'capture.conversion.loss.tableTooLarge': 'tables kept as plain lines',
  'capture.conversion.loss.nestedTable': 'tables inside tables flattened',
  'capture.conversion.loss.orderedList': 'numbered lists turned into bullets',
  'capture.conversion.loss.nestedList': 'nested lists flattened',
  'capture.conversion.loss.listStyle': 'lettered lists renumbered',
  'capture.conversion.loss.listDepth': 'deeply nested lists flattened',
  'capture.conversion.loss.footnote': 'footnotes dropped',
  'capture.conversion.loss.math': 'formulas dropped',
  'capture.conversion.loss.video': 'embedded video dropped',
  'capture.conversion.loss.unknownTag': 'parts of the page not understood',
  'capture.conversion.loss.largeCode': 'very large code blocks',
  'capture.conversion.convertedFully': 'This page converted fully.',
  'capture.conversion.openSource': 'Open the saved source',
  'capture.conversion.noSnapshot': 'No saved source was kept for this item.',
  'capture.conversion.snapshotGone':
    'The saved source is gone, so this item cannot be converted again.',
  'capture.conversion.editedRefused':
    'You edited this item, so it is not converted again. Your text stays as you wrote it.',
  'capture.conversion.reconverted': 'Converted again with the newer converter.',
  'capture.conversion.reportLabel': 'What conversion kept · {count} lost',
  'capture.conversion.reportLabelClean': 'Conversion report',
  'capture.conversion.badge': '{count} lost',
  'capture.conversion.badgeHint': 'Conversion dropped {count}: open the report',
  'capture.conversion.counts': '{source} characters in, {text} stored',
  'capture.conversion.dismiss': 'Hide this report',
}

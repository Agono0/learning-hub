/**
 * English words for the reading surfaces this slice fixed (S5-RV5y): the highlights page and its
 * list, palette, resurface card and note export, the reader-tools page's own headings, and the two
 * hand-highlight controls on /reading.
 *
 * Every one of these strings was hardcoded English in the component before this lane existed, which
 * is why an Arabic reader got an English frame on four reading surfaces: the pages painted their
 * headings, filter chips, bulk actions and export links from literals, not from a catalog. The keys
 * are named after the surface and the thing on screen, not after the component, so a later split of
 * one of these files does not orphan a key.
 *
 * Placeholders are `{name}` in both languages; the Arabic file keeps the same placeholder names so
 * `scripts/check-i18n-parity.mjs` and the placeholder gate both pass.
 */
export const en = {
  // The page frame (/reading/highlights).
  's5rv5y.hl.breadcrumb': 'Reading',
  's5rv5y.hl.title': 'Highlights',
  's5rv5y.hl.subtitle':
    'Every highlight in one place: filter, select, export, and turn them into cards.',

  // The palette legend.
  's5rv5y.palette.label': 'Highlight colours',
  's5rv5y.palette.caption':
    'Each colour can mean something of your own. The meaning is shown beside the swatch, so colour is never the only thing carrying it.',
  's5rv5y.palette.placeholder': '{name}: what does it mean?',
  's5rv5y.palette.slotYellow': 'Yellow',
  's5rv5y.palette.slotGreen': 'Green',
  's5rv5y.palette.slotBlue': 'Blue',
  's5rv5y.palette.slotPink': 'Pink',

  // The list.
  's5rv5y.hl.all': 'All highlights',
  's5rv5y.hl.undo': 'Undo',
  's5rv5y.hl.noMatches': 'No matches.',
  's5rv5y.hl.stateNew': 'new',
  's5rv5y.hl.stateKept': 'kept',
  's5rv5y.hl.stateDiscarded': 'discarded',
  's5rv5y.hl.cardLinked': 'card linked',
  's5rv5y.hl.cardUnlinked': 'card unlinked',
  's5rv5y.hl.chipCount': '{label} ({count})',
  's5rv5y.hl.from': 'From',
  's5rv5y.hl.to': 'To',
  's5rv5y.hl.countOf': '{shown} of {total}',
  's5rv5y.hl.selectAll': 'Select all',
  's5rv5y.hl.invert': 'Invert',
  's5rv5y.hl.keep': 'Keep',
  's5rv5y.hl.discard': 'Discard',
  's5rv5y.hl.toDrafts': 'To card drafts',
  's5rv5y.hl.copy': 'Copy',
  's5rv5y.hl.selected':
    '{count, plural, zero {none selected} one {# selected} two {# selected} few {# selected} many {# selected} other {# selected}}',
  's5rv5y.hl.dates': 'Dates',
  's5rv5y.hl.calendarGregorian': 'gregorian',
  's5rv5y.hl.calendarHijri': 'hijri',
  's5rv5y.hl.calendarBoth': 'both',
  's5rv5y.hl.exportSelected': 'Export selected:',
  's5rv5y.hl.exportFiltered': 'Export filtered:',
  's5rv5y.hl.formatMarkdown': 'Markdown',
  's5rv5y.hl.formatCsv': 'CSV',
  's5rv5y.hl.formatCitations': 'Citations',
  's5rv5y.hl.rowMeta': '{source} · {state}',
  's5rv5y.hl.rowCard': 'card {id}',
  's5rv5y.hl.empty': 'No highlights match.',
  's5rv5y.hl.selectRow': 'Select highlight {id}',
  's5rv5y.hl.cardDrafts':
    'Card drafts ({count, plural, zero {none} one {# draft} two {# drafts} few {# drafts} many {# drafts} other {# drafts}})',
  's5rv5y.hl.frontFor': 'Front for highlight {id}',
  's5rv5y.hl.deck': 'Deck',
  's5rv5y.hl.chooseDeck': 'Choose a deck',
  's5rv5y.hl.createCards': 'Create cards',
  's5rv5y.hl.closeDrafts': 'Close drafts',

  // The resurface card.
  's5rv5y.res.title': 'Worth another look',
  's5rv5y.res.discardTitle': 'Letting these go would be honest',

  // The note and card-link controls on /reading.
  's5rv5y.link.link': 'Link card',
  's5rv5y.link.unlink': 'Unlink card {id}',
  's5rv5y.link.manualTitle': 'Add a highlight by hand',
  's5rv5y.link.addHighlight': 'Add highlight',
  's5rv5y.export.csv': 'CSV',
  's5rv5y.export.json': 'JSON',

  // The reader-tools page's own words.
  's5rv5y.tools.subtitle':
    'What the reading core actually does: ink regions in reading order, footnotes and quotes taken from the passage, and the fragment library.',
  's5rv5y.tools.region': 'Region {index}',
  's5rv5y.tools.regionPage': 'p. 4',
  's5rv5y.tools.footnotes': 'Footnotes in the passage',
  's5rv5y.tools.quote': 'A quote taken from the passage',
  's5rv5y.tools.endnotes':
    '{count, plural, zero {no notes would move} one {# note would move} two {# notes would move} few {# notes would move} many {# notes would move} other {# notes would move}} to the end of the document.',
  's5rv5y.tools.library': 'Fragment library',
  's5rv5y.tools.libraryCounts':
    '{count, plural, zero {no fragments} one {# fragment} two {# fragments} few {# fragments} many {# fragments} other {# fragments}}: {breakdown}',
  's5rv5y.tools.nothingSaved': 'Nothing saved yet.',
  's5rv5y.tools.libraryEmptyHint':
    'Save a highlight, a diagram or an ink selection and it lands here with its tags.',
  's5rv5y.tools.noQuoteHint':
    'Select text in the reader and choose Quote to keep it with its source.',
  's5rv5y.tools.fragmentKinds': '{count} {kind}',
} as const

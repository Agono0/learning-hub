/**
 * Message keys owned by lane 11b for the print view (spec 10.104 PRK-001).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.print.deck': '{name}',
  'l11b.print.filter': 'filtered: {filter}',
  'l11b.print.count': '{count, plural, =0 {no cards} one {# card} other {# cards}}',
  'l11b.print.date': 'printed {date}',
  'l11b.print.layout.pairs': 'Front and back side by side',
  'l11b.print.layout.duplex': 'Fronts, then backs (for duplex)',
  'l11b.print.pagesheet.empty': 'This page has no text, so the sheet carries only its name.',
  'l11b.print.print': 'Print or save as PDF',
  'l11b.print.empty': 'Nothing matches this selection, so there is nothing to print.',
  'l11b.print.err': 'The cards could not be read, so nothing was laid out for printing.',
  'l11b.print.menu': 'Print cards',
  'l11b.print.back': 'Back',
  'l11b.print.page': 'page {page} of {total}',
  'l11b.print.side.fronts': 'fronts · page {page} of {total}',
  'l11b.print.side.backs': 'backs · page {page} of {total}',
  'l11b.print.sheet': '{pages, plural, one {# sheet} other {# sheets}} · {paper}',
  'l11b.print.partial':
    'the first {shown} of {total} cards; the rest of the deck is not on this sheet',
  'l11b.print.longcard':
    '{count, plural, one {one card is longer than a sheet and prints on a sheet of its own} other {# cards are longer than a sheet and print on sheets of their own}}',
  'l11b.print.image': 'image',
  'l11b.print.range.from': 'from sheet',
  'l11b.print.range.to': 'to sheet',
  'l11b.print.range.number': 'Sheet numbers are whole numbers.',
  'l11b.print.range.empty-document': 'This document has no sheets, so there is nothing to print.',
  'l11b.print.range.invalid':
    'The document has {pages, plural, one {# sheet} other {# sheets}}; that range is not on it.',
  'l11b.print.range.passes':
    '{sheets, plural, one {# sheet} other {# sheets}} in {passes, plural, one {# pass} other {# passes}} of up to {perPass} sheets each.',
  'l11b.print.refused':
    'This deck came from a channel that does not allow export, so it cannot be printed as a sheet to pass on. Your own cards print freely.',
}

/**
 * The layer panel and the keys it speaks (spec 18/21 LYR-001, LYR-005; lane S5INK).
 *
 * One lane file per slice: the keys for the six layer rows, the hidden-kind banner, the scan line and the
 * heavy-page line. English here, Arabic in ./s5ink-layers.ar.
 */
export const en: Record<string, string> = {
  's5ink.layers.title': 'Layers',
  's5ink.layers.stackNote':
    'The order is fixed: the page template at the bottom, then a background image, images, highlights, ink, and the page text on top.',
  's5ink.layers.kind.template': 'Page template',
  's5ink.layers.kind.background': 'Background image',
  's5ink.layers.kind.images': 'Images',
  's5ink.layers.kind.highlights': 'Highlights',
  's5ink.layers.kind.ink': 'Ink',
  's5ink.layers.kind.text': 'Page text',
  's5ink.layers.count': '{count}',
  's5ink.layers.empty': 'This page has nothing but its template.',
  's5ink.layers.hideKind': 'Hide {kind}',
  's5ink.layers.showKind': 'Show {kind}',
  's5ink.layers.show': 'Show',
  's5ink.layers.hiddenBanner': '{kinds} hidden on this page.',
  's5ink.layers.hiddenAnnounce': 'Hidden on this page: {kinds}',
  's5ink.layers.pin': 'Keep this hidden when I leave the page',
  's5ink.layers.pinned': 'Kept on this device',
  's5ink.scan.line':
    'This document is a scan: its pages are pictures, so search and copy have no text to work with yet.',
  's5ink.scan.mixed': 'Some pages have no text: {pages}',
  's5ink.scan.noTextYet': 'This document has no text yet, so there is nothing to search.',
  's5ink.scan.pageMark': 'No text',
  's5ink.scan.dismiss': 'Dismiss',
  's5ink.ink.strokes': "the page's ink",
  's5ink.ink.heavy':
    'This page has {count, plural, zero {no strokes} one {# stroke} two {# strokes} few {# strokes} many {# strokes} other {# strokes}}. Ink is shown as a picture here so the page stays quick.',
}

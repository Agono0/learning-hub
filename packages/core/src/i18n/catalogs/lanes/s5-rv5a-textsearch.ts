/**
 * Message keys for searching inside a document's text layer (spec 18/15 TLR-004), section 5 slice
 * S5-RV5A. Both locales live in this pair and nowhere else. The kind and confidence words come from
 * `l18-ocr-text-layer`, so a recognized hit is labeled by the same sentence everywhere.
 */
export const en: Record<string, string> = {
  's5.rv5a.title': 'Find in this document',
  's5.rv5a.label': 'Search the text of this document',
  's5.rv5a.placeholder': 'Search this document',
  's5.rv5a.open': 'Find in document',
  's5.rv5a.close': 'Close search',
  's5.rv5a.tooShort':
    'Type at least {count, plural, zero {no characters} one {# character} two {# characters} few {# characters} many {# characters} other {# characters}} to search.',
  's5.rv5a.noTextYet': 'This document has no text yet, so there is nothing to search.',
  's5.rv5a.noMatches': 'No match for "{query}" in this document.',
  's5.rv5a.searching': 'Searching...',
  's5.rv5a.error': 'The search could not run. Try again.',
  's5.rv5a.total': '{count, plural, one {# match} other {# matches}}',
  's5.rv5a.position': 'Match {current} of {total}',
  's5.rv5a.page': 'Page {page}',
  's5.rv5a.jump': 'Go to page {page}: {context}',
  's5.rv5a.previous': 'Previous match',
  's5.rv5a.next': 'Next match',
  's5.rv5a.results': 'Search results',
  's5.rv5a.stale':
    '{count, plural, one {# page is being updated and was left out.} other {# pages are being updated and were left out.}}',
}

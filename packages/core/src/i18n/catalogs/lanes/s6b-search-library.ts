/**
 * Message keys for the one library search (SRCH-1, section 6 slice B). Own file, own prefix: no other lane edits it.
 * Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  's6b.search.mode.label': 'Search over',
  's6b.search.mode.everything': 'Everything',
  's6b.search.mode.library': 'Library, highlights, handwriting, files',
  's6b.search.kind.legend': 'Kinds of result',
  's6b.search.kind.all': 'All kinds',
  's6b.search.kind.attachment': 'Attached file',
  's6b.search.highlights.legend': 'Highlights',
  's6b.search.highlights.all': 'Kept and new',
  's6b.search.highlights.new': 'New',
  's6b.search.highlights.kept': 'Kept',
  's6b.search.highlights.discarded': 'Discarded',
  's6b.search.state.building.missing':
    'The search index has not been built yet, so text inside attached files was not searched. Everything else was.',
  's6b.search.state.building.building':
    'The search index is still being rebuilt, so text inside attached files was not searched yet. Everything else was.',
  's6b.search.state.timeout': 'Search took too long. These results arrived; not finished: {kinds}.',
  's6b.search.state.partial': 'Could not read: {kinds}. The rest is shown.',
  's6b.search.skipped': 'Not searched: {kinds}',
  's6b.search.unapplied': 'These filters do not apply here and were left out: {list}',
  's6b.search.count': 'Showing {shown} of {matched}',
  's6b.search.truncated':
    'Showing {shown} of {matched}. Narrow the search or pick a kind to see the rest.',
  's6b.search.hit.page': 'Page: {page}',
  's6b.search.hit.handwritingPage': 'Page {page}',
  's6b.search.hit.file': 'File: {file}',
  's6b.search.hit.trashed': 'In the trash',
  's6b.search.hit.reanchor': 'The source text changed. The position may be off.',
  's6b.search.hit.feedsReview': 'Feeds review',
  's6b.search.hit.noLink': 'No page to open',
  's6b.search.band.high': 'high confidence',
  's6b.search.band.medium': 'medium confidence',
  's6b.search.band.low': 'low confidence',
  's6b.search.privacy.local':
    'The search index is on this device, in your own database. What you search for is not logged.',
  's6b.search.ink.title': 'Handwriting in search',
  's6b.search.ink.hint':
    'Handwriting is searched only for the notebooks you turn on. Turning one off deletes its recognized text and keeps the ink.',
  's6b.search.ink.owner': '{name}: {recognized} of {pages} pages recognized',
  's6b.search.ink.enable': 'Search {name}',
  's6b.search.ink.none': 'No handwriting notebooks yet.',
  's6b.search.ink.countLine':
    '{count, plural, one {# page is not recognized, so it was not searched.} other {# pages are not recognized, so they were not searched.}}',
  's6b.search.ink.error': 'Could not change handwriting search. Try again.',
  's6b.search.error': 'Search failed.',
  's6b.search.retry': 'Try again',
}

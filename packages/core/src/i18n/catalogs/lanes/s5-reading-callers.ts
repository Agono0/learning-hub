/**
 * Message keys owned by section 5's reading-callers slices: what the import summary says about the
 * conversion before a book is uploaded, the control that returns the reader to where they were,
 * and the two zoom steps for a screen with no pinch. Add this lane's keys here, in both locales,
 * and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * The Arabic keeps the labels short and says the loss plainly, because a note that lost its text
 * is the one thing on that summary a reader has to be able to act on.
 */
export const en: Record<string, string> = {
  's5.reading-callers.epub.notes': 'Notes: {count}',
  's5.reading-callers.epub.leaving': 'a link leaves this book',
  's5.reading-callers.epub.losses': '{count} notes lost their text in this book',
  's5.reading-callers.back': 'Back to where I was',
  's5.reading-callers.zoom.in': 'Zoom in',
  's5.reading-callers.zoom.out': 'Zoom out',
  's5.reading-callers.error.status.400': 'The request was not valid.',
  's5.reading-callers.error.status.404': 'That item is gone or was never here.',
  's5.reading-callers.error.status.409': 'That conflicts with what is already saved.',
  's5.reading-callers.error.status.410': 'That is no longer available.',
  's5.reading-callers.error.status.413': 'That file is too big to upload.',
  's5.reading-callers.error.status.422': 'The server could not read that content.',
  's5.reading-callers.error.status.502': 'The site could not be reached.',
  's5.reading-callers.error.code.not_found': 'That item is gone or was never here.',
  's5.reading-callers.error.code.source_not_found': 'That source is gone.',
  's5.reading-callers.error.code.source_or_card_not_found': 'That source or card is gone.',
  's5.reading-callers.error.code.card_not_found': 'That card is gone.',
  's5.reading-callers.error.code.deck_not_found': 'That deck is gone.',
  's5.reading-callers.error.code.not_a_book': 'That source is not a book.',
  's5.reading-callers.error.code.page_not_found': 'That page does not exist in this book.',
  's5.reading-callers.error.code.invalid_id': 'That link points to a source that does not exist.',
  's5.reading-callers.error.code.invalid_page': 'That page number is not valid.',
  's5.reading-callers.error.code.invalid_query': 'That search or filter is not valid.',
  's5.reading-callers.error.code.invalid_snooze': 'Pick {first}, {second} or {third} days.',
  's5.reading-callers.error.code.id_required': 'Choose which source first.',
  's5.reading-callers.error.code.source_id_required': 'Choose which source first.',
  's5.reading-callers.error.code.file_required': 'Choose a file first.',
  's5.reading-callers.error.code.unsupported_file_type':
    'Only PDF, EPUB, Markdown and text files can be added.',
  's5.reading-callers.error.code.malformed_form': 'The upload did not arrive whole. Try again.',
  's5.reading-callers.error.code.empty_text_file': 'That text file is empty.',
  's5.reading-callers.error.code.invalid_epub': 'That EPUB file is damaged or not valid.',
  's5.reading-callers.error.code.invalid_youtube_url': 'That is not a YouTube video link.',
  's5.reading-callers.error.code.file_too_large': 'That file is over the {max} MB limit.',
  's5.reading-callers.error.code.page_too_large':
    'That page is too large to import. Paste the text instead.',
  's5.reading-callers.error.code.chapter_too_large':
    'A chapter in this book is too large to import. Split the book or paste the text instead.',
  's5.reading-callers.error.code.fetch_too_large': 'That page is too large to import.',
  's5.reading-callers.error.code.fetch_blocked': 'That address was refused for safety.',
  's5.reading-callers.error.code.fetch_failed': 'The site did not answer. Try again later.',
  's5.reading-callers.error.code.no_readable_text':
    'That page has no readable text. Paste the article text instead.',
  's5.reading-callers.error.code.captions_unavailable':
    'This video has no captions to import. Paste its transcript instead.',
  's5.reading-callers.error.code.captions_empty':
    'The captions had no text. Paste the transcript instead.',
  's5.reading-callers.error.code.token_empty': 'That word has no letters or digits.',
  's5.reading-callers.error.code.card_exists': 'You already have a card for that word.',
  's5.reading-callers.error.code.no_sq3r_session': 'There is no SQ3R session for this source yet.',
  's5.reading-callers.error.code.restore_window_closed':
    'The time to restore that highlight has passed.',
  's5.reading-callers.error.code.restore_not_found': 'That highlight is no longer in the trash.',
  's5.reading-callers.error.code.restore_source_gone':
    'The source of that highlight is gone, so it cannot come back.',
  's5.reading-callers.error.code.restore_duplicate': 'That highlight is already back.',
  's5.reading-callers.error.default': 'Something went wrong with reading. Try again.',
}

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
  's5.reading-callers.error.code.invalid_snooze':
    'Pick {days, plural, one {# day} other {# days}}.',
  's5.reading-callers.error.code.file_too_large': 'That file is over the {mb} MB limit.',
  's5.reading-callers.error.code.chapter_too_large':
    'A chapter in this book is too large to import. Split the book or paste the text instead.',
}

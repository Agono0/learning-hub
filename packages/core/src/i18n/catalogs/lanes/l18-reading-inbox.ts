/**
 * Words for the reading inbox (spec 18/06 RWF-009, RWF-011, RWF-006 and RWF-012).
 *
 * One lane for the four features that share a screen: the read-later queue and its reasons, the
 * bookmarks import, the literature note a source can have, and the card a note can become.
 */
export const en: Record<string, string> = {
  'l18.inbox.title': 'Read later',
  'l18.inbox.subtitle': 'What you saved, grouped by why you saved it.',
  'l18.inbox.empty.title': 'Nothing saved yet',
  'l18.inbox.empty.hint': 'Save a link, a document or a highlight to read it later.',
  'l18.inbox.allRead': 'Everything here has been read.',
  'l18.inbox.counts': '{unread} waiting of {total} saved',
  'l18.inbox.filter.all': 'All',
  'l18.inbox.reason.this_week': 'This week',
  'l18.inbox.reason.this_weekHint': 'Read it before the week is out.',
  'l18.inbox.reason.reference': 'Reference',
  'l18.inbox.reason.referenceHint': 'Worth keeping to look things up.',
  'l18.inbox.reason.course': 'Course',
  'l18.inbox.reason.courseHint': 'It belongs to a course you are taking.',
  'l18.inbox.reason.fun': 'For fun',
  'l18.inbox.reason.funHint': 'Nothing depends on it.',
  'l18.inbox.reason.none': 'No reason',
  'l18.inbox.reason.noneHint': 'Saved without a reason; these sort last.',
  'l18.inbox.markRead': 'Mark read',
  'l18.inbox.markUnread': 'Put back in the queue',
  'l18.inbox.clearReason': 'Clear the reason',
  'l18.inbox.remove': 'Remove from the queue',
  'l18.inbox.open': 'Open',
  'l18.inbox.continue': 'Continue reading',
  'l18.inbox.folder': 'From {folder}',
  'l18.inbox.import.title': 'Import browser bookmarks',
  'l18.inbox.import.hint':
    'Choose the HTML file your browser exported. Folders named like a reason become that reason.',
  'l18.inbox.import.choose': 'Choose a bookmarks file',
  'l18.inbox.import.result': '{added} added, {skipped} already saved, {failed} skipped',
  'l18.inbox.import.truncated':
    'The file had more links than one import takes; the rest were left out.',
  'l18.inbox.import.empty': 'That file has no bookmarks in it.',
  'l18.inbox.note.create': 'Create the literature note',
  'l18.inbox.note.open': 'Open the literature note',
  'l18.inbox.note.insertQuotes': 'Insert the highlights I kept',
  'l18.inbox.note.inserted': '{count} quotes inserted.',
  'l18.inbox.note.none': 'No kept highlights to insert yet.',
  'l18.inbox.note.citationChanged': 'The citation has changed since this note was written.',
  'l18.inbox.note.brokenSource': 'The source this note was written from has been deleted.',
  'l18.inbox.note.deleteAsksCard':
    'This note has a review card. Keep the card or delete it with the note?',
  'l18.inbox.review.title': 'Review this note',
  'l18.inbox.review.created': 'Card created. It joins the normal schedule.',
  'l18.inbox.review.noQuote': 'Add a quote to the note first: the card answers with it.',
  'l18.inbox.review.noTitle': 'Give the note a heading first: that is what the card asks.',
  'l18.inbox.error': 'That did not work. Try again.',
}

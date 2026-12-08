/**
 * Message keys owned by lane l6-reading-sq3r (English): the SQ3R and study-mode tabs, the ingest sheet,
 * the highlight triage buttons and the feedback strings on /reading. Keys are prefixed `l6rs.`.
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6rs.ghost.theFragment': 'the fragment',
  'l6rs.ghost.define':
    'Manual mode — no AI configured. Write the definitions yourself in a note: list the key terms in {quote}, one definition per line, in your own words (the effort IS the encoding).',
  'l6rs.ghost.simplify':
    "Manual mode — no AI configured. Self-explain: rewrite {quote} for a smart 15-year-old, keeping every technical term but explaining it. Where you can't simplify is a gap — log it in the Journal.",
  'l6rs.ghost.flashcard':
    'Manual mode — no AI configured. Make the card by hand from {quote}: click "→ cards" on any highlight below or use SQ3R Review mode to convert your Q&As directly into cards.',
  'l6rs.ghost.failed': 'The reading prompt could not be written.',
  'l6rs.ghost.manualTitle': 'Manual mode — no AI configured; shows offline active-learning prompt',
  'l6rs.mode.define': 'define',
  'l6rs.mode.simplify': 'simplify',
  'l6rs.mode.flashcard': 'Make flashcard',
  'l6rs.fb.wordPromoted': 'Word promoted to FSRS flashcard!',
  'l6rs.fb.cardFailed': 'Could not create card',
  'l6rs.fb.cardsFailed': 'Could not create flashcards',
  'l6rs.fb.uploadFailed': 'Upload failed',
  'l6rs.fb.importRejected': 'Could not import source',
  'l6rs.fb.importFailed': 'Import failed',
  'l6rs.fb.extractFailed': 'Extraction failed',
  'l6rs.fb.allLinked': 'All answered SQ3R questions are already linked to flashcards.',
  'l6rs.fb.cardsCreated':
    '{count, plural, one {Created # FSRS flashcard from your SQ3R Q&As!} other {Created # FSRS flashcards from your SQ3R Q&As!}}',
  'l6rs.fb.added': 'Added "{title}".',
  'l6rs.fb.addedWithChapters':
    '{chapters, plural, one {Added "{title}" (# chapter).} other {Added "{title}" (# chapters).}}',
  'l6rs.fb.imported': 'Imported "{title}".',
  'l6rs.fb.extracted':
    '{count, plural, one {Extracted # highlight candidate into the triage queue.} other {Extracted # highlight candidates into the triage queue.}}',
  'l6rs.studyTab.incremental': 'Incremental Reader',
  'l6rs.studyTab.sq3r': 'SQ3R Guided Study',
  'l6rs.studyTab.ledger': 'Vocabulary Ledger',
  'l6rs.gloss.definition': 'Definition: {definition}',
  'l6rs.read.finish': 'Finish source',
  'l6rs.read.next': 'Next fragment →',
  'l6rs.read.atEnd': 'At end of source',
  'l6rs.read.extractSel': 'Extract highlight (from selection)',
  'l6rs.read.extractAuto': 'Extract highlights (auto)',
  'l6rs.sq3r.tagline':
    'Robinson’s SQ3R method turns passive reading into retrieval-ready encoding.',
  'l6rs.sq3r.progress':
    '{count, plural, one {# of 5 SQ3R steps completed} other {# of 5 SQ3R steps completed}}',
  'l6rs.sq3r.step.survey': '1. Survey',
  'l6rs.sq3r.step.question': '2. Question',
  'l6rs.sq3r.step.read': '3. Read',
  'l6rs.sq3r.step.recite': '4. Recite',
  'l6rs.sq3r.step.review': '5. Review',
  'l6rs.sq3r.surveyDone': 'Survey done → Formulate Questions',
  'l6rs.sq3r.questionHint':
    'Write 2–5 explicit questions you intend to answer while reading. Searching for answers turns passive eye movement into active foraging.',
  'l6rs.sq3r.add': 'Add',
  'l6rs.sq3r.startReading': 'Start Active Reading →',
  'l6rs.sq3r.hideAndRecite': 'Hide text & Recite from memory →',
  'l6rs.sq3r.closedBook': 'Closed-book Recitation:',
  'l6rs.sq3r.closedBookBody':
    'Without looking at the text, write everything you remember from this section.',
  'l6rs.sq3r.hideText': 'Hide text',
  'l6rs.sq3r.peekText': 'Peek text to check gaps',
  'l6rs.sq3r.cardBadge': 'Card #{id}',
  'l6rs.sq3r.proceedReview': 'Proceed to Review & Flashcard Minting →',
  'l6rs.sq3r.creating': 'Creating cards…',
  'l6rs.sq3r.convert': 'Convert Q&As to FSRS Flashcards',
  'l6rs.ledger.readyForSrs':
    '{count, plural, one {Ready for SRS (#x / {days}d)} other {Ready for SRS (#x / {days}d)}}',
  'l6rs.ledger.encounters':
    '{count, plural, one {# encounter • {days, plural, one {# day} other {# days}}} other {# encounters • {days, plural, one {# day} other {# days}}}}',
  'l6rs.triage.title': 'Triage queue ({count}) — keep or discard',
  'l6rs.triage.keep': 'Keep',
  'l6rs.triage.discard': 'Discard',
  'l6rs.triage.toCards': '→ cards',
  'l6rs.triage.strength': 'strength {percent}',
  'l6rs.ingest.import': 'Import source',
  'l6rs.ingest.importing': 'Importing…',
  'l6rs.ingest.tabFile': 'File (PDF / EPUB / MD)',
  'l6rs.ingest.tabUrl': 'Web URL',
  'l6rs.ingest.tabYoutube': 'YouTube',
  'l6rs.ingest.tabMarkdown': 'Paste / Markdown',
  'l6rs.ingest.customTitle': 'Custom title (optional)',
  'l6rs.ingest.priority': 'Priority (0–100)',
  'l6rs.ingest.articleUrl': 'Article URL',
  'l6rs.ingest.youtubeUrl': 'YouTube video URL',
  'l6rs.ingest.markdownText': 'Markdown or plain text',
}

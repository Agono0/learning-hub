/**
 * Message keys for the reading unit's own panels (unit C2, lane B): the library progress panel, the
 * statistics and retention panel, the notes export, the reader's tools sheet, the navigator, the
 * selection bar and the share dialog.
 *
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts). Numbers that a reader could want in their own numerals arrive
 * as placeholders; a fixed option label (thirty days) is written in Arabic numerals in the Arabic
 * value rather than as a literal digit in a sentence.
 */
export const en: Record<string, string> = {
  // Library progress (18/30 PRG-001).
  'l6b.progress.section': 'Library progress',
  'l6b.progress.title': 'Progress',
  'l6b.progress.sort.progress': 'Progress',
  'l6b.progress.sort.title': 'Title',
  'l6b.progress.sort.lastOpened': 'Last opened',
  'l6b.progress.sortLabel': 'Sort the library',
  'l6b.progress.loading': 'Loading progress…',
  'l6b.progress.loadError': 'Could not load the library.',
  'l6b.progress.saveError': 'Could not save that.',
  'l6b.progress.retry': 'Try again',
  'l6b.progress.empty':
    'Nothing in the library yet. Import a source above and it will appear here with how far you got.',
  'l6b.progress.barLabel': '{title}: {label}',
  'l6b.progress.markFinished': 'Mark finished',
  'l6b.progress.markUnread': 'Mark unread',
  'l6b.progress.notice.finished': 'Marked "{title}" finished.',
  'l6b.progress.notice.unread': 'Marked "{title}" unread.',
  'l6b.progress.notice.exported': 'Exported {n} sources to {name}.',
  'l6b.progress.exportNote':
    'The export writes the stored percent and status for each source, and flags a status this build does not know instead of changing it.',

  // Statistics and retention (18/30 PRG-004, PRV-002).
  'l6b.stats.section': 'Reading statistics and retention',
  'l6b.stats.title': 'Statistics and retention',
  'l6b.stats.reading': 'Reading statistics',
  'l6b.stats.syncDevices': 'Sync between my own devices',
  'l6b.stats.socialSurfaces': 'Show my numbers on social surfaces',
  'l6b.stats.legend': 'Which numbers a social surface would show',
  'l6b.stats.number.pages': 'Pages read',
  'l6b.stats.number.minutes': 'Minutes',
  'l6b.stats.number.streak': 'Streak',
  'l6b.stats.number.finished': 'Books finished',
  'l6b.stats.shared.none': 'Nothing about your reading is visible to anyone else.',
  'l6b.stats.shared.some': 'Others would see: {list}.',
  'l6b.stats.thirdParty.on': 'A third party receives reading events.',
  'l6b.stats.thirdParty.off': 'No third party analytics receives a reading event.',
  'l6b.stats.turnOff': 'Turn statistics off',
  'l6b.stats.notice.off':
    'Statistics are off. Per page history was deleted; the totals stay in settings.',
  'l6b.retention.title': 'Retention',
  'l6b.retention.note':
    'Retention removes derived data only. The source file and your annotations are never touched, and an item with a pending write is skipped.',
  'l6b.retention.kind.transcripts': 'Transcripts',
  'l6b.retention.kind.extractedText': 'Extracted text',
  'l6b.retention.days.keep': 'Keep',
  'l6b.retention.days.30': '30 days',
  'l6b.retention.days.90': '90 days',
  'l6b.retention.days.365': 'A year',
  'l6b.retention.skipped': '{n} items were skipped because a write is still pending.',
  'l6b.retention.offLine': 'Turning retention off stops future runs. {note}',
  'l6b.retention.turnOff': 'Turn transcript retention off',

  // Export notes (18/30 PRG-005).
  'l6b.notes.section': 'Export notes',
  'l6b.notes.title': 'Export notes',
  'l6b.notes.description': 'A Markdown file, grouped by page, with each note under its quote.',
  'l6b.notes.descriptionLarge':
    'A Markdown file, grouped by page, with each note under its quote. This many notes build in the background.',
  'l6b.notes.keptOnly': 'Kept only',
  'l6b.notes.loadError': 'Could not load the notes.',
  'l6b.notes.notice.exported': 'Exported {n} notes.',
  'l6b.notes.background': '{n} notes is past {max}; the file builds in the background.',
  'l6b.notes.fileTitle': 'Reading',
  'l6b.notes.filterKept': 'kept highlights only',

  // The reader's tools sheet (18/30 PRG-002, PRG-003, PRG-006).
  'l6b.tools.title': 'Reading tools',
  'l6b.close': 'Close',
  'l6b.tools.layout': 'Layout',
  'l6b.tools.margins': 'Margins',
  'l6b.tools.marginWidth': 'Margin width',
  'l6b.tools.columns': 'Columns',
  'l6b.tools.columns.auto': 'Auto',
  'l6b.tools.columns.one': 'One',
  'l6b.tools.columns.two': 'Two',
  'l6b.tools.columns.twoNote': 'Two columns, each inside the eighty character line.',
  'l6b.tools.columns.oneNote': 'One column. A second one appears only on a wider screen.',
  'l6b.tools.justify': 'Justify text',
  'l6b.tools.hyphenate': 'Hyphenate',
  'l6b.tools.hyphenate.on': "Breaks words at the language's own hyphenation points.",
  'l6b.tools.hyphenate.off':
    'Off for this book: its language is not one the platform hyphenates, and a wrong break inside a joined word is worse than a ragged edge.',
  'l6b.tools.mode': 'Mode',
  'l6b.tools.modeLabel': 'Reading mode',
  'l6b.tools.modeNote':
    'Switching keeps your place. Skim keeps headings and highlights and folds the body away.',
  'l6b.tools.showBody': 'Show the body',
  'l6b.tools.zones': 'Tapping and swiping',
  'l6b.tools.zonesLabel': 'Tap zones',
  'l6b.tools.tapEdges': 'Tap the edges to turn pages',
  'l6b.tools.edgeWidth': 'Edge width',
  'l6b.tools.edgeZoneWidth': 'Edge zone width',
  'l6b.tools.aids': 'Reading aids',
  'l6b.tools.pace': 'Time left in the book',
  'l6b.tools.paceNote':
    'Computed from your own pace once you have three sessions; labelled as an average until then.',
  'l6b.tools.marker': 'Resume marker',
  'l6b.tools.markerNote':
    'A bar and a word where you left off. Turning it off keeps the saved position.',

  // The navigator (18/30 PRG-003).
  'l6b.nav.marksLabel': 'Where the marks are in this document',
  'l6b.nav.slot.none': 'Position {n}: no marks',
  'l6b.nav.slot.marks': 'Position {n}: {count} marks, mostly {kind}',
  'l6b.nav.of': '{label} of {count}',
  'l6b.nav.goTo': 'Go to',
  'l6b.nav.pageNumber': 'Page number',
  'l6b.nav.position': 'Reading position',
  'l6b.nav.go': 'Go',

  // The share dialog (18/30 PRG-005, PRV-001).
  'l6b.share.title': 'Share {title}',
  'l6b.share.kind.file': 'The book file',
  'l6b.share.kind.annotations': 'Highlights and notes',
  'l6b.share.kind.statistics': 'Reading statistics',
  'l6b.share.kind.transcripts': 'Transcripts',
  'l6b.share.audience.none': 'Nobody',
  'l6b.share.audience.link': 'Anyone with the link',
  'l6b.share.audience.people': 'People I choose',
  'l6b.share.who': 'Who can see {kind}',
  'l6b.share.revoke': 'Revoke the file share',
  'l6b.share.revoked': 'The file is no longer shared, and so are the shares made here.',
  'l6b.share.revokeNote':
    'Revoking the file also revokes the shares made in this dialog. A share you made separately for one annotation stays until you change it.',

  // The selection bar (18/37 VRT-002).
  'l6b.selection.label': 'Selected text',
  'l6b.selection.characters': '{count} characters',
  'l6b.selection.pieces': '{n} pieces',
  'l6b.selection.copy': 'Copy',
  'l6b.selection.highlight': 'Highlight',
  'l6b.selection.notice.copied': 'Copied the text, not the shape of the line.',
  'l6b.selection.notice.copyFailed': 'Could not copy. The browser refused the clipboard.',
  'l6b.selection.notice.saved': 'Saved as a highlight.',
}

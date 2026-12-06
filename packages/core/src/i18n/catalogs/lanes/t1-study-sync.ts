/**
 * Message keys for the Chunks and Resurface screens and for the line that says whether a learner's
 * plan is saved to the server (T1). Add this lane's keys here, in both locales, and nowhere else.
 * Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'studysync.status.loading': 'Loading your saved plan…',
  'studysync.status.checking': 'Showing the copy on this device. Checking the server…',
  'studysync.status.synced': 'Saved to your account. Other devices see it.',
  'studysync.status.syncedAdopted':
    'Saved to your account. Changes from another device were added to this screen.',
  'studysync.status.pending': 'Changes not saved yet…',
  'studysync.status.saving': 'Saving…',
  'studysync.status.offline':
    'Cannot reach the server. Showing the copy on this device; other devices will not see it yet.',
  'studysync.status.offlineUnsaved':
    'Cannot reach the server. Your changes are kept on this device and will be saved when it connects.',
  'studysync.status.offlineNeverRead':
    'Cannot reach the server, so this may not be your latest plan. Anything you change here is kept on this device and merged when it connects.',
  'studysync.status.signedOut': 'You are signed out. Sign in to save this to your account.',
  'studysync.status.signedOutUnsaved':
    'You are signed out. Your changes are kept on this device. Sign in to save them to your account.',
  'studysync.status.notAllowed':
    'This account cannot save a plan to the server, so it stays on this device only.',
  'studysync.status.invalid':
    'The server did not accept this plan, so it is kept on this device only.',
  'studysync.status.tooLarge':
    'This plan is too large to save to the server. It stays on this device.',
  'studysync.status.conflictLoop':
    'Another device keeps changing this plan, so it could not be saved. Try again in a moment.',
  'studysync.saveNow': 'Save now',

  'chunks.title': 'Chunks',
  'chunks.subtitle': 'Read one long document as parts you can finish',
  'chunks.cut.heading': 'The document',
  'chunks.cut.titleLabel': 'Title',
  'chunks.cut.pagesLabel': 'Pages',
  'chunks.cut.partsLabel': 'Parts',
  'chunks.cut.action': 'Cut into parts',
  'chunks.cut.failed': 'That cut does not fit the document: {problems}',
  'chunks.empty.title': 'No parts yet',
  'chunks.empty.body':
    'Set a page count and cut the document. Every part then tracks its own progress, summary and highlights.',
  'chunks.progress.heading': 'Progress',
    'chunks.progress.line':
    '{done} of {total, plural, zero {no parts} one {# part} two {# parts} few {# parts} many {# parts} other {# parts}} done, {percent}% of the pages read',
  'chunks.progress.next': 'The next part to read is {name} (pages {start} to {end}).',
  'chunks.progress.first': 'First part',
  'chunks.progress.planText': 'Plan as text',
    'chunks.progress.files':
    '{count, plural, zero {no files} one {# file} two {# files} few {# files} many {# files} other {# files}}: {names}',
  'chunks.part.pages': 'pages {start} to {end}',
  'chunks.part.due': 'due {day}',
  'chunks.part.late': 'late',
  'chunks.part.undo': 'Undo',
  'chunks.part.markDone': 'Mark done',
  'chunks.part.dueToday': 'Due today',
  'chunks.part.noSummary': 'No summary yet.',
  'chunks.part.highlights':
    '{count, plural, one {# highlight} other {# highlights}}, export name {file}',
    'chunks.highlights.heading':
    'Highlights ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'chunks.highlights.page': 'Page',
  'chunks.highlights.passage': 'Passage',
  'chunks.highlights.passagePlaceholder': 'What you want to keep',
  'chunks.highlights.add': 'Add',
  'chunks.highlights.none': 'Nothing kept yet.',
  'chunks.highlights.group': '{name} ({count})',
  'chunks.highlights.item': 'Page {page}: {text}',
  'chunks.highlights.belongs': 'Page {page} belongs to {name}.',
  'chunks.summaries.heading': 'Summaries',
  'chunks.summaries.search': 'Search what you wrote',
  'chunks.plan.heading': 'Reading plan',
  'chunks.plan.startDay': 'Start day',
  'chunks.plan.goal': '{name}: {day}',
  'chunks.plan.files':
    '{count, plural, one {# exportable file} other {# exportable files}} when you are done.',

  'resurface.title': 'Resurface',
  'resurface.subtitle': 'One queue a day, from what you kept',
  'resurface.add.heading': 'Add an excerpt',
  'resurface.add.placeholder': 'A passage to revisit',
  'resurface.add.action': 'Add',
  'resurface.add.library':
    '{count, plural, one {# excerpt} other {# excerpts}} in your library. The queue is fixed for {day}.',
  'resurface.undo.offer': 'Discarded. Undo for {seconds} seconds.',
  'resurface.undo.action': 'Undo',
  'resurface.undo.restored': 'Restored.',
  'resurface.undo.expired': 'The undo window has passed; the excerpt stays discarded.',
  'resurface.empty.body':
    'Add an excerpt, or come back tomorrow: each item is shown once a day at most.',
  'resurface.queue.line':
    '{count, plural, =0 {Today’s queue: 0 items} one {Today’s queue: # item} other {Today’s queue: # items}}',
  'resurface.empty.source':
    'The queue is built once a day from the excerpts you kept while reading.',
  'resurface.item.heading': 'Today’s item: {why}',
  'resurface.item.line':
    '{left} left today, strength {strength}, counts as seen after {seconds}s on screen',
  'resurface.item.line.unseen': '{left} left today, counts as seen after {seconds}s on screen',
  'resurface.keep': 'Keep',
  'resurface.discard': 'Discard',
  'resurface.suggest.label': '{label}: {count}',
  'resurface.suggest.keep': 'Keep: {text}',
    'resurface.suggest.ticked':
    '{count, plural, zero {none ticked} one {# ticked} two {# ticked} few {# ticked} many {# ticked} other {# ticked}}',
  'resurface.suggest.none': 'Tick one to save it',
  'resurface.suggest.save': 'Save ticked',
  'resurface.suggest.nothing': 'Nothing ticked, so nothing was saved.',
  'resurface.suggest.saved':
    '{count, plural, one {# sentence} other {# sentences}} saved at strength {strength}.',
  'resurface.cloze.heading': 'Cloze card',
  'resurface.cloze.placeholder': 'A word from the excerpt to blank out',
  'resurface.cloze.make': 'Make card',
  'resurface.cloze.tooShort': 'This excerpt is too short to make a cloze card from.',
  'resurface.cloze.dropped': 'Dropped: that word is not in the excerpt as written.',
  'resurface.cloze.check':
    '{kept} kept, {dropped} dropped against the excerpt the card was made from.',
}

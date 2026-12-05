/**
 * Message keys owned by lane S35 (cap-i18n): the capture share page's tabs, quick box and share
 * sheet. Both locales live in the pair cap-i18n.ts and cap-i18n.ar.ts.
 */
export const en: Record<string, string> = {
  'capture.i18n.quick.title': 'Quick capture',
  'capture.i18n.quick.openBudget': 'open in {ms} ms',
  'capture.i18n.quick.captured': 'Captured',
  'capture.i18n.quick.field': 'Capture',
  'capture.i18n.quick.placeholder': 'Type it and press Enter. Escape keeps it as a draft.',
  'capture.i18n.quick.save': 'Save',
  'capture.i18n.quick.keepDraft': 'Keep as draft',
  'capture.i18n.quick.saved': 'saved',
  'capture.i18n.quick.failed':
    'The local write failed ({why}). Your text is still in the box and was not cleared.',
  'capture.i18n.quick.storageFull': 'storage is full',
  'capture.i18n.quick.storageUnavailable': 'storage is unavailable',
  'capture.i18n.quick.draftKept': 'Draft kept:',
  'capture.i18n.quick.reopen': 'Reopen',
  'capture.i18n.quick.shortcut': 'Shortcut',
  'capture.i18n.quick.shortcutHint':
    'A combination already in use is reported, never taken silently.',
  'capture.i18n.quick.addShortcut': 'Add shortcut',
  'capture.i18n.quick.conflict': 'That combination is already taken by {combo}.',
  'capture.i18n.tools.label': 'Capture tool',
  'capture.i18n.tools.quick': 'Quick box',
  'capture.i18n.tools.clip': 'Clip a page',
  'capture.i18n.tools.selection': 'From a selection',
  'capture.i18n.tools.templates': 'Templates',
  'capture.i18n.tools.structure': 'Template structure',
  'capture.i18n.tools.voice': 'Voice',
  'capture.i18n.tools.queue': 'Queue',
  'capture.i18n.share.title': 'Share sheet',
  'capture.i18n.share.openBudget': 'opened in {ms} ms (target {target} ms)',
  'capture.i18n.share.nothingShared':
    'Nothing was shared with this screen. Share a link, a text or a file from another app and it lands here.',
  'capture.i18n.share.whatSaved': 'What will be saved',
  'capture.i18n.share.whatSavedHint': 'Kept as it arrived: only line endings are normalised.',
  'capture.i18n.share.mixesDirection':
    'This text mixes Arabic and Latin letters, so each run keeps its own direction.',
  'capture.i18n.share.titleCut':
    'The title was cut at {characters} characters; the cut never splits a character.',
  'capture.i18n.share.lastDecks':
    'The last decks you used. A deck gets a note unless you ask for a card.',
  'capture.i18n.share.readOnlyChip': '(read only)',
  'capture.i18n.share.rememberedChip': 'remembered',
  'capture.i18n.share.makeCard': 'Make a card instead of a note',
  'capture.i18n.share.save': 'Save',
  'capture.i18n.share.chooseDestination': 'Choose destination',
  'capture.i18n.share.dismiss': 'Dismiss',
  'capture.i18n.share.keyboardRaised':
    'The save button is raised {px} px so the keyboard cannot cover it.',
  'capture.i18n.share.slowOpen':
    'This sheet took longer than {limit} ms to open. Trace id {trace} is recorded so the device can be found later.',
  'capture.i18n.share.openHeading': 'While the sheet is open',
  'capture.i18n.share.openBody':
    'Nothing opens behind the sheet: no database and no sync engine start here, and it is styled from design tokens alone. Language comes from {source} until the account settings arrive.',
  'capture.i18n.share.waitingHeading': 'Waiting shares',
  'capture.i18n.share.nothingWaiting': 'Nothing is waiting.',
  'capture.i18n.share.waitingCount':
    '{count, plural, one {# item is waiting to send.} other {# items are waiting to send.}}',
  'capture.i18n.share.countOnly': 'The notification names the count and nothing about the content.',
  'capture.i18n.share.failedLine': 'A share failed: {reason}.',
  'capture.i18n.share.noLockPreview': 'No preview is shown on the lock screen.',
  'capture.i18n.share.nextAttempt': 'Next automatic attempt in {seconds} s.',
  'capture.i18n.share.attemptsSpent':
    'The automatic attempts are spent; the item stays here as failed.',
  'capture.i18n.share.payloadKept': 'The payload is kept for {days} days after the failure.',
  'capture.i18n.share.payloadPassed':
    'The payload passed its seven day window and goes with one notice.',
  'capture.i18n.share.retry': 'Retry this share',
  'capture.i18n.share.openInInbox': 'Open it in the inbox',
  'capture.i18n.share.removedAfter': 'A failed share was removed after {days} days.',
  'capture.i18n.share.sizeNeverRetried':
    'A share refused for its size is never retried, because waiting does not shrink it.',
  'capture.i18n.share.lockPrivacy':
    'The lock screen privacy setting covers share notifications too.',
  'capture.i18n.share.recovered':
    '{count, plural, one {# share recovered from the last launch.} other {# shares recovered from the last launch.}}',
  'capture.i18n.share.recoveredDropped':
    '{count, plural, one {# more share was refused by the container limit.} other {# more shares were refused by the container limit.}}',
  'capture.i18n.share.handoff':
    'The handoff never waits for the main app: the container holds ten shares and {mb} MB, and a share past either limit is refused with the count shown here. Container now: {used} of {max}.',
  'capture.i18n.share.refuseUnsupported':
    'This app shared a file type the capture target cannot take.',
  'capture.i18n.share.refuseEmpty': 'The share carried nothing to save.',
  'capture.i18n.share.refusalFull':
    'The handoff container is full ({limit}), so this share was refused. {dropped} refused so far.',
  'capture.i18n.share.limitItems': 'ten shares',
  'capture.i18n.share.limitBytes': '{mb} MB',
  'capture.i18n.share.fileGone':
    'The shared file is no longer here. Share it again from the other app.',
  'capture.i18n.share.emptyTrimmed': 'Nothing to save: the share was empty once trimmed.',
  'capture.i18n.share.badAddress':
    'That address is not one this app can open, so it was not saved.',
  'capture.i18n.share.outboxFull': 'The outbox is full, so this share waits for the next launch.',
  'capture.i18n.share.savedInbox': 'Saved to the inbox.',
  'capture.i18n.share.savedAs.note': 'Saved as a note in {deck}.',
  'capture.i18n.share.savedAs.card': 'Saved as a card in {deck}.',
  'capture.i18n.share.savedAs.resource': 'Saved as a resource in {deck}.',
  'capture.i18n.share.savedAs.inbox-item': 'Saved as an inbox item in {deck}.',
  'capture.i18n.share.cleaned':
    '{where} The address was cleaned to {url}, without the tracking parameters.',
  'capture.i18n.share.toast': 'Share saved',
  'capture.i18n.share.readOnlyStatus': '{name} is read only, so it cannot take this share.',
  'capture.i18n.share.cannotTake': 'That destination cannot take this share.',
  'capture.i18n.share.rememberedFor': '{name} is remembered for {app} and offered next time.',
  'capture.i18n.share.thisApp': 'this app',
  'capture.i18n.share.destination': 'Destination: {name}.',
  'capture.i18n.share.choosePrompt': 'Choose where this goes. The share is kept while you pick.',
  'capture.i18n.share.savedDone': 'Saved.',
  'capture.i18n.share.openInbox': 'Open the inbox',
  'capture.i18n.selection.title': 'From a selection',
  'capture.i18n.selection.text': 'Selected text',
  'capture.i18n.selection.textHint':
    'Up to {count, plural, one {# character} other {# characters}}; the source URL and the quote are kept with it.',
  'capture.i18n.selection.html': 'Selected HTML (optional)',
  'capture.i18n.selection.htmlHint':
    'A table or a code block here becomes the card front as structure, up to {count, plural, one {# character} other {# characters}}.',
  'capture.i18n.selection.pageUrl': 'Page address',
  'capture.i18n.selection.structureKept': 'structure kept',
  'capture.i18n.selection.plainFront': 'plain text front',
  'capture.i18n.selection.structureEmpty': 'structure found but empty',
  'capture.i18n.selection.chars': '{count, plural, one {# character} other {# characters}}',
  'capture.i18n.selection.tooLong':
    'The selection is longer than {count, plural, one {# character} other {# characters}}, so it was cut and the full text is offered as an attachment.',
  'capture.i18n.selection.save': 'Save selection',
  'capture.i18n.selection.savedUndo':
    'Saved. Undo is available for {count, plural, one {# second} other {# seconds}}.',
  'capture.i18n.selection.undo': 'Undo',
  'capture.i18n.selection.removed': 'Selection removed.',
  'capture.i18n.selection.toastSaved': 'Selection saved',
  'capture.i18n.selection.omnibox': 'Address bar',
  'capture.i18n.selection.omniboxPlaceholder': '{keyword}the thought, or {keyword}https://…',
  'capture.i18n.selection.omniboxHint':
    'Keyword {keyword}: text saves text, a URL after it saves a link.',
  'capture.i18n.selection.omniboxSave': 'Save from address bar',
  'capture.i18n.selection.wouldSaveLink': 'This would save a link: {text}',
  'capture.i18n.selection.wouldSaveText': 'This would save a text: {text}',
  'capture.i18n.selection.blank':
    'A selection of only white space is refused with a reason, not saved silently.',
  'capture.i18n.selection.savedPlain': 'Saved with its source and quote.',
  'capture.i18n.selection.savedTrimmed':
    'Saved. {count, plural, one {# character} other {# characters}} kept; the full text is offered as an attachment.',
  'capture.i18n.selection.omniboxEmpty':
    'Type {keyword} and then the text, or a URL to save a link.',
  'capture.i18n.selection.savedLink': 'Saved as a link from the address bar.',
  'capture.i18n.selection.savedText': 'Saved as text from the address bar.',
  'capture.i18n.structure.title': 'Template structure',
  'capture.i18n.structure.schema': 'Schema',
  'capture.i18n.structure.body': 'Template body',
  'capture.i18n.structure.broken': '{count, plural, one {# broken} other {# broken}}',
  'capture.i18n.structure.matches': 'matches the schema',
  'capture.i18n.structure.simulate': 'Simulate a schema change',
  'capture.i18n.structure.markedNow': 'The template was marked the moment the schema changed.',
  'capture.i18n.structure.markedLate': 'The mark arrived late.',
  'capture.i18n.structure.blocked':
    'Missing: {list}. The template is blocked, not applied in part.',
  'capture.i18n.structure.remapped': ' Renamed and remapped: {list}.',
  'capture.i18n.structure.remove': 'Remove {name} in one click',
  'capture.i18n.structure.removedKept':
    'Removed {property} from the body; the previous version is kept for {count, plural, one {# day} other {# days}}.',
  'capture.i18n.structure.removed': 'Removed {property}.',
  'capture.i18n.structure.prevKept': 'The previous version is kept until {date}.',
  'capture.i18n.structure.prevExpired': 'The previous version has expired.',
  'capture.i18n.structure.dynamic': 'Dynamic blocks',
  'capture.i18n.structure.modeLive': 'live',
  'capture.i18n.structure.modeOnce': 'expand once',
  'capture.i18n.structure.noLast': 'no last result',
  'capture.i18n.structure.lastStale': 'last: {result} (stale)',
  'capture.i18n.structure.snapshot': 'Snapshot',
  'capture.i18n.structure.snapshotDone': 'Exported as a static snapshot: "{text}" with a note.',
  'capture.i18n.structure.newQuery': 'New block query',
  'capture.i18n.structure.makeLive': 'Make it live (labelled)',
  'capture.i18n.structure.add': 'Add block',
  'capture.i18n.structure.liveStored': 'A live block stores the query and not the results.',
  'capture.i18n.structure.expandedOnce': 'Expanded once: the block will not re-evaluate on open.',
  'capture.i18n.structure.liveLabelled': 'A live block is labelled in the editor.',
  'capture.i18n.structure.expandDefault': 'Expand once is the default.',
  'capture.i18n.structure.unchanged': 'Changing a block never reaches items already created.',
  'capture.i18n.structure.defaults': 'Defaults',
  'capture.i18n.structure.titleLabel': 'Title',
  'capture.i18n.structure.applyDefaults': 'Apply defaults to a new row',
  'capture.i18n.structure.noDefault': 'Nothing was empty, so no default applied.',
  'capture.i18n.structure.applied': 'Applied: {list}. A value you typed always wins.',
  'capture.i18n.structure.impact':
    'Changing a default affects {future, plural, one {# future row} other {# future rows}} a week and {existing, plural, one {# existing row} other {# existing rows}}.',
  'capture.i18n.structure.noFill': 'A default never fills a gap on an update.',
  'capture.i18n.structure.bulkPreview': 'Preview a bulk apply',
  'capture.i18n.structure.bulkNone':
    'No existing row is empty, so a bulk apply would change nothing.',
  'capture.i18n.structure.bulkSome':
    'A bulk apply would change {count, plural, one {# row} other {# rows}}: {list}.',
  'capture.i18n.structure.empty': '(empty)',
  'capture.i18n.structure.orphan':
    'The default for topic points at an option that no longer exists, so it is cleared before the next row is created.',
  'capture.i18n.templates.title': 'Capture templates',
  'capture.i18n.templates.gallery': 'Gallery',
  'capture.i18n.templates.needsPaid': ' · needs a paid pack',
  'capture.i18n.templates.install': 'Install',
  'capture.i18n.templates.reinstall': 'Reinstall',
  'capture.i18n.templates.update': 'Update',
  'capture.i18n.templates.updateBody': 'Update (body changed)',
  'capture.i18n.templates.remove': 'Remove',
  'capture.i18n.templates.statusPaid': '{name} needs a paid pack, so it was not installed.',
  'capture.i18n.templates.statusUnknownVar':
    '{name} uses a variable this app does not know, so it was not installed.',
  'capture.i18n.templates.installed':
    '{name} installed as a copy; a later gallery change will not reach it.',
  'capture.i18n.templates.updated': 'Updated to the gallery version.',
  'capture.i18n.templates.stays': 'The installed copy stays as it was.',
  'capture.i18n.templates.removedItems': 'Removed, and the items it made were removed too.',
  'capture.i18n.templates.removedKeep': 'Removed. Items already made from it are untouched.',
  'capture.i18n.templates.write': 'Write a template',
  'capture.i18n.templates.name': 'Name',
  'capture.i18n.templates.bodyLabel': 'Body',
  'capture.i18n.templates.variables':
    'Variables: {list}. An unknown one stays visible instead of turning blank.',
  'capture.i18n.templates.unknown':
    'Unknown {count, plural, one {variable} other {variables}}: {list}.',
  'capture.i18n.templates.unknownAt': '{name} at {index}',
  'capture.i18n.templates.preview': 'preview',
  'capture.i18n.templates.previewFresh': 'Preview is up to date.',
  'capture.i18n.templates.previewWait': 'Next preview in {ms} ms.',
  'capture.i18n.templates.direction': 'Content direction: {direction} {source}',
  'capture.i18n.templates.dirRtl': 'rtl',
  'capture.i18n.templates.dirLtr': 'ltr',
  'capture.i18n.templates.overridden': '(overridden)',
  'capture.i18n.templates.fromInterface': '(interface)',
  'capture.i18n.templates.previewStops':
    'The preview stops at {count, plural, one {# character} other {# characters}}; the template itself is not cut.',
  'capture.i18n.templates.apply': 'Apply it to a capture',
  'capture.i18n.templates.destination': 'Destination',
  'capture.i18n.templates.destInbox': 'inbox',
  'capture.i18n.templates.destDeck': 'deck',
  'capture.i18n.templates.destCourse': 'course',
  'capture.i18n.templates.offered':
    '{count, plural, one {# template} other {# templates}} can be applied to {destination}.',
  'capture.i18n.templates.offeredPre':
    '{count, plural, one {# template} other {# templates}} can be applied to {destination}, and {name} is preselected from last time.',
  'capture.i18n.templates.titleLabel': 'Title',
  'capture.i18n.templates.titleHint':
    'A field you typed keeps its value; a template only fills what is empty.',
  'capture.i18n.templates.saveBlocked': 'The save is blocked until {list} has a value.',
  'capture.i18n.templates.missingAtCapture':
    'Missing at capture time: {list} — the item will carry that note.',
  'capture.i18n.templates.applyBtn': 'Apply template',
  'capture.i18n.templates.applied': 'Template applied to the capture.',
  'capture.i18n.templates.move': 'Move it between workspaces',
  'capture.i18n.templates.export': 'Export as a file',
  'capture.i18n.templates.import': 'Import a file',
  'capture.i18n.templates.exported':
    'Exported. The file names its schema and carries nothing about you.',
  'capture.i18n.templates.tooBig': 'That file is over {kb} KB, so it was refused.',
  'capture.i18n.templates.badVersion':
    'The file is version {found}; this app reads version {expected}.',
  'capture.i18n.templates.imported':
    'Imported {name}: {mapped, plural, one {# property} other {# properties}} mapped, {unmapped, plural, one {# property} other {# properties}} could not be mapped.',
  'capture.i18n.templates.collision':
    ' A template called {name} exists; rename to {renamed} or replace it.',
  'capture.i18n.templates.badFile': 'That file is not a template file this app can read.',
  'capture.i18n.templates.lastImported':
    'Last imported: {name}, schema {schema}, version {version}.',
  'capture.i18n.clip.title': 'Clip a page',
  'capture.i18n.clip.address': 'Page address',
  'capture.i18n.clip.titleOpt': 'Title (optional)',
  'capture.i18n.clip.clip': 'Clip it',
  'capture.i18n.clip.cleaned':
    'The address is cleaned before it is sent: {url}. A default port, anything before the @ and the tracking parameters are dropped, and the rest is sorted.',
  'capture.i18n.clip.already':
    'This page is already saved, so clipping it again would make a second item.',
  'capture.i18n.clip.anyway': 'Clip it anyway',
  'capture.i18n.clip.fetches': 'The server fetches {url} as an anonymous visitor.',
  'capture.i18n.clip.seesSaved': ' What it sees is what is saved, not what you see.',
  'capture.i18n.clip.tooLarge': 'This page is over the 5 MB article cap.',
  'capture.i18n.clip.wall':
    'This page shows a wall ({wall}), so the clip is labelled partial. The wall is respected: {bypass}. {notice}',
  'capture.i18n.clip.noBypass': 'no cookie, header or captcha is ever used',
  'capture.i18n.clip.paywall': 'The page text mentions a paywall marker.',
  'capture.i18n.clip.noarchiveNote':
    'The page opts out of archiving, which is honoured as a note rather than a refusal.',
  'capture.i18n.clip.tagsProps': 'Tags and properties',
  'capture.i18n.clip.onlyProps': 'Only the properties a page can hold are shown: {list}.',
  'capture.i18n.clip.tag': 'Tag',
  'capture.i18n.clip.tagHint': 'An exact match is reused; a new tag waits for a confirm.',
  'capture.i18n.clip.addTag': 'Add tag',
  'capture.i18n.clip.nested': 'Allow nested tags',
  'capture.i18n.clip.nestedOff': 'Nested tags are off, so a slash does not nest this tag.',
  'capture.i18n.clip.newTag': 'New tag "{tag}" — press confirm to create it.',
  'capture.i18n.clip.lastUsed': 'Last used on this site: {list} — one tap reuses them.',
  'capture.i18n.clip.pages': 'Pages',
  'capture.i18n.clip.pagesError': 'A number, or leave it empty.',
  'capture.i18n.clip.topic': 'Topic',
  'capture.i18n.clip.noOption': 'No option matches.',
  'capture.i18n.clip.fragmentTitle': 'The fragment that would be stored',
  'capture.i18n.clip.fragmentLabel': 'Paste the page fragment (optional)',
  'capture.i18n.clip.fragmentHint':
    'Scripts, forms, iframes, tracking pixels and positioning styles are removed here.',
  'capture.i18n.clip.nodes':
    '{kept, plural, one {# node} other {# nodes}} kept, {removed} removed.',
  'capture.i18n.clip.fifth': ' More than a fifth of the nodes were removed, so the clip says so.',
  'capture.i18n.clip.noarchive': 'The page says noarchive',
  'capture.i18n.clip.noindex': 'The page says noindex',
  'capture.i18n.clip.extAsks': 'What the extension asks for',
  'capture.i18n.clip.hostAccess': 'Host access: {list}.',
  'capture.i18n.clip.allSites':
    ' All sites is declared, and the install screen says it reads every website.',
  'capture.i18n.clip.clipOnly':
    'Clip only mode: {permissions} on {hosts}, with no all-sites access.',
  'capture.i18n.clip.pageReading': 'A page-reading permission is described in this table.',
  'capture.i18n.clip.noPageReading':
    'This table describes no page-reading permission, so nothing here needs the page body. The manifest still declares scripting, which is a gap between the two.',
  'capture.i18n.clip.defaultAccess': 'Default access is {access};',
  'capture.i18n.clip.blockedPage':
    ' the blocked page is reachable from every site, which the disclosure says.',
  'capture.i18n.clip.badAddress':
    'That address is not one the clipper can save: only http and https pages are fetched.',
  'capture.i18n.clip.badRequest':
    'The request carried a field it must never carry, so it was not sent.',
  'capture.i18n.clip.offerBookmark':
    'The page could not be read, so the bookmark fallback is offered.',
  'capture.i18n.clip.savedReader': 'Saved to the reader.',
  'capture.i18n.clip.secondTry': 'Saved on the second attempt.',
  'capture.i18n.clip.extractFail':
    'The server could not extract this page. Save it as a bookmark instead.',
  'capture.i18n.clip.overMb': 'The page is over {mb} MB, which is the limit a clip hits first.',
  'capture.i18n.clip.nothingSaved':
    'Nothing was saved. The outcome is shown once, not retried in a loop.',
  'capture.i18n.voice.addMinutes': 'Add {count} minutes',
  'capture.i18n.voice.allowCloud': 'Allow cloud transcription',
  'capture.i18n.voice.atLimit': 'Recording stops at ten minutes and the audio is kept.',
  'capture.i18n.voice.badgeMachine': 'machine made',
  'capture.i18n.voice.badgeNone': 'no transcript',
  'capture.i18n.voice.badgeTyped': 'typed by you',
  'capture.i18n.voice.capLine': 'Stops at the cap: {mins} min, audio kept.',
  'capture.i18n.voice.capOff': 'transcription off',
  'capture.i18n.voice.capStopDeleted':
    'Transcription stops at the cap; the audio is kept. Turning the provider off deletes the transcripts already made.',
  'capture.i18n.voice.capStopKept':
    'Transcription stops at the cap; the audio is kept. Turning the provider off keeps the transcripts already made.',
  'capture.i18n.voice.capUsed': '{used} / {cap} min',
  'capture.i18n.voice.clock': '{secs}s / {mins} min',
  'capture.i18n.voice.destDeck': 'deck',
  'capture.i18n.voice.destPage': 'page',
  'capture.i18n.voice.destTrash': 'trash',
  'capture.i18n.voice.eightyPercent': 'Eighty percent of the monthly transcription cap is used.',
  'capture.i18n.voice.goesCloud': 'Transcription goes to {provider}; the audio leaves the device.',
  'capture.i18n.voice.hintMachine': 'A machine made transcript is marked as such.',
  'capture.i18n.voice.hintNone':
    'No transcription ran; anything typed here is yours, not machine made.',
  'capture.i18n.voice.micRefused': 'The microphone was refused, so nothing was recorded.',
  'capture.i18n.voice.moveLine': 'Moves to {targets}.',
  'capture.i18n.voice.noMicAccess':
    'This browser has no microphone access, so nothing was recorded.',
  'capture.i18n.voice.noOnDevice':
    'This device has no on-device transcription. The note saves audio only, and transcription can be offered later.',
  'capture.i18n.voice.noProviderNeeded':
    'No other feature needs a provider, so this one can stay off.',
  'capture.i18n.voice.playback': 'Playback',
  'capture.i18n.voice.providerLabel': 'Provider',
  'capture.i18n.voice.recAudioOnly':
    'Recording. No transcription is available here, so the note will save as audio only.',
  'capture.i18n.voice.recCloud':
    'Recording. Transcription: {provider}; the audio leaves the device.',
  'capture.i18n.voice.recDevice': 'Recording. Transcription on this device.',
  'capture.i18n.voice.record': 'Record',
  'capture.i18n.voice.recordingBtn': 'Recording…',
  'capture.i18n.voice.removeMinutes': 'Remove {count}',
  'capture.i18n.voice.retention':
    '{statement}: the retention statement at {link} is unverified until someone reads it.',
  'capture.i18n.voice.rewind': 'Rewind 10s',
  'capture.i18n.voice.runsDevice':
    'Transcription runs on this device; the audio does not leave it.',
  'capture.i18n.voice.saveNote': 'Save the note',
  'capture.i18n.voice.saved':
    'Saved as a voice note: {secs}s, {format}, encrypted with the other attachments.',
  'capture.i18n.voice.savedStopped': 'It stopped at the cap and the audio was kept.',
  'capture.i18n.voice.stop': 'Stop',
  'capture.i18n.voice.theProvider': 'the provider',
  'capture.i18n.voice.title': 'Voice capture',
  'capture.i18n.voice.transcriptFailed':
    'Transcription failed. The audio is kept ({ref}…) and one retry is offered.',
  'capture.i18n.voice.transcriptOpt': 'Transcript (optional)',
  'capture.i18n.voice.transcriptionTitle': 'Transcription',
  'capture.i18n.voice.tryTranscription': 'Try transcription',
  'capture.i18n.voice.waveHidden': 'Waveform: hidden.',
  'capture.i18n.voice.waveShown': 'Waveform: shown.',
}

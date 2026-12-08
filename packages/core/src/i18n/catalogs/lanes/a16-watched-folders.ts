/**
 * Message keys owned by lane A16 (spec 17.12 watched folders and email-in edge cases). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts). The accessibility lane owns capture.a11y.* keys; none are defined here.
 *
 * WFD-005 (`core/watch/health.ts`): each of the four failure cases is one line with a reason and one
 * action, so each gets a message key and the two actions get a label. The English here is the
 * sentence `failureLine` already returns, copied verbatim rather than reworded.
 */
export const en: Record<string, string> = {
  'a16.watch.failure.folderMissing': 'The watched folder is no longer at this path.',
  'a16.watch.failure.permissionRevoked': 'Access to the watched folder was revoked.',
  'a16.watch.failure.driveUnmounted': 'The drive holding the watched folder is not mounted.',
  'a16.watch.failure.folderReplacedByFile': 'A file now sits where the watched folder was.',
  'a16.watch.action.chooseFolderAgain': 'Choose the folder again',
  'a16.watch.action.pause': 'Pause the watch',
  // The panel itself (`components/capture/intake/WatchedFolderPanel.tsx`): the surface the six keys
  // above are the failure half of. A heading and one sentence, because everything else the panel
  // says is a count, a file name, or one of the folder-import lines it reuses.
  'a16.watch.panel.title': 'Watched folders',
  'a16.watch.panel.hint':
    'Point at a folder and see which files it would pick up. Nothing is imported until you say so, and a folder that cannot be read says why.',
  // The watch that persists (`apps/web/src/lib/watch-store.ts`, `watch-handle.ts`): what it promises
  // about its cadence, the paused state, the empty scan, and the two controls the module's rules
  // give a person over a watch they already made.
  'a16.watch.panel.openOnly':
    'A watch scans while this page is open. Closing the tab stops it.',
  'a16.watch.state.paused': 'This watch is paused.',
  'a16.watch.scan.none': 'Nothing new since the last scan.',
  'a16.watch.action.resume': 'Resume the watch',
  'a16.watch.action.remove': 'Remove the watch',
  'a16.watch.remove.keeps':
    'Removing the watch stops the scanning and keeps everything it already imported.',
  // WFD-006: the question the danger control asks, with the counts stated before anything happens.
  // The counts are the imported files this watch made; the items themselves stay in the library.
  'a16.watch.remove.question': 'Remove this watch?',
  'a16.watch.remove.kept':
    '{count, plural, zero {No imported files} one {# imported file} other {# imported files}} from this folder stay in your library.',
  'a16.watch.remove.records':
    'The folder is let go and {count, plural, zero {no file records} one {# file record} other {# file records}} are forgotten, so adding the folder again imports those files as new.',
  'a16.watch.remove.keep': 'Keep the watch',
  'a16.watch.remove.confirm': 'Remove the watch',
  // The two failure states a person actually reaches, each with the sentence that says what the
  // state means for their files. The headline above each stays the module's own wording.
  'a16.watch.failure.permissionRevokedDetail':
    'Nothing has been read since access lapsed. Allow it again and the watch picks up where it stopped, without importing anything twice.',
  'a16.watch.failure.folderMissingDetail':
    'If the folder was moved or renamed, choose it where it is now. If it was deleted, remove the watch. What it already imported stays in your library.',
  // A lapsed grant is one press on the handle already held, not a trip back through the picker.
  'a16.watch.action.allowAgain': 'Allow access again',
}

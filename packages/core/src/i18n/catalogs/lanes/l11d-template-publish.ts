/**
 * Message keys owned by lane 11d for the publish dialog and the needs shown on the install sheet
 * (spec 49, VTB-420 and VTB-430). Kept in their own lane file so the template builder lane file
 * is not edited in parallel. Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11d.publish.title': 'Review before you publish',
  'l11d.publish.intro':
    'Nothing is published until you press the button below. You can withdraw a release later; installed copies stay.',
  'l11d.publish.open': 'Review and publish',
  'l11d.publish.running': 'Running checks',
  'l11d.publish.ready': 'Ready to publish',
  'l11d.publish.blocked':
    '{count, plural, one {Fix # error before publishing.} other {Fix # errors before publishing.}}',
  'l11d.publish.warnings':
    '{count, plural, one {# warning. You can still publish.} other {# warnings. You can still publish.}}',
  'l11d.publish.summary': 'What will be published',
  'l11d.publish.version': 'Version',
  'l11d.publish.size': 'Size',
  'l11d.publish.sizeValue': '{kb} KB in {files, plural, one {# file} other {# files}}',
  'l11d.publish.languages': 'Languages',
  'l11d.publish.noteLabel': 'What changed',
  'l11d.publish.noteHint': '{count} of {limit} characters. Learners read this in the change log.',
  'l11d.publish.handle': 'Your handle',
  'l11d.publish.visibility': 'Who can install',
  'l11d.publish.visibility.invite': 'Only people with an invite can install.',
  'l11d.publish.visibility.link': 'Anyone with the link can install.',
  'l11d.publish.visibility.fixed':
    'This template already has a channel. Its visibility stays as it is: {words}',
  'l11d.publish.linkWarning':
    'A link works like a key. Anyone who gets it can install and copy this template, and you cannot take the link back from people who already have it.',
  'l11d.publish.linkConfirm': 'I understand that anyone with the link can install this template.',
  'l11d.publish.rights':
    'I made this template or have the right to use everything in it, and it contains no personal data.',
  'l11d.publish.dryRun': 'Check the package',
  'l11d.publish.dryRunOk':
    'Package verified: {kb} KB, hash {hash}. A device would install it as is.',
  'l11d.publish.dryRunUpdate':
    'Package verified, but this app would need an update before it could install it.',
  'l11d.publish.dryRunFailed': 'The package check failed at {stage}: {message}',
  'l11d.publish.confirm': 'Publish release',
  'l11d.publish.publishing': 'Publishing',
  'l11d.publish.retry': 'Try again',
  'l11d.publish.cancel': 'Cancel',
  'l11d.publish.published': 'Published version {version} to channel {channel}.',
  'l11d.publish.failed': 'Publishing failed: {reason}',
  'l11d.check.document-error': 'Template problem: {message}',
  'l11d.check.document-warning': 'Template note: {message}',
  'l11d.check.asset': 'Asset problem: {message}',
  'l11d.check.dynamic-ref':
    'A binding on {deckId} picks its deck while the template runs. Learners cannot map that. Use a fixed deck name.',
  'l11d.check.incomplete-language':
    'Some text has no translation in {language}. It will show in the default language there.',
  'l11d.check.no-rtl-variant':
    'No right-to-left language is listed. Readers of Arabic will see the page mirrored but untuned.',
  'l11d.check.rights-unconfirmed':
    'Confirm that you have the rights and that no personal data is inside.',
  'l11d.check.note-too-long': 'The change note is {chars} characters. The limit is {limit}.',
  'l11d.check.no-change-note': 'No change note. Learners will see a version with no explanation.',
  'l11d.check.not-installable': 'This app cannot draw these widgets: {widgets}.',
  'l11d.needs.title': 'What this template needs',
  'l11d.needs.none': 'Nothing beyond the app itself.',
  'l11d.needs.appVersion': 'App version {version} or newer',
  'l11d.needs.widgets': '{count, plural, one {# kind of widget} other {# kinds of widgets}}',
  'l11d.needs.sources':
    '{count, plural, one {Reads # value from your study data} other {Reads # values from your study data}}',
  'l11d.needs.content': 'Decks and plans it expects',
  'l11d.needs.capabilities': 'What it may do',
  'l11d.cap.readLearnerData': 'Read counts and averages from your own study data on this device.',
  'l11d.cap.storeLearnerInput': 'Keep what you type or tick in it.',
  'l11d.cap.openExternalLink': 'Open a web page, only after you confirm.',
  'l11d.cap.startStudy': 'Start a review, a focus timer or a plan.',
  'l11d.map.title': 'Choose your decks',
  'l11d.map.hint':
    'The template names these. Pick one of yours for each, or skip. A skipped one shows an empty state.',
  'l11d.map.deck': 'Deck "{name}"',
  'l11d.map.blueprint': 'Plan "{name}"',
  'l11d.map.skip': 'Skip',
  'l11d.map.choose': 'Choose one of your decks',
  'l11d.map.noDecks': 'You have no decks yet, so these will start empty.',
  'l11d.install.updateApp':
    'This template needs a newer version of the app, so it was not installed. Update the app and try again.',
  'l11d.install.updateAppMissing': 'Missing: {missing}',
}

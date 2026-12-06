/**
 * Message keys owned by the publish-to-web lane (spec 04 PGS-290 to PGS-295). Add this lane's keys
 * here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * The one sentence a publisher reads before turning the switch on is `publish.anyoneSentence`, and
 * the exposure list under it is the same list the server returns, so a rule cannot drift between the
 * dialog and the render.
 */
export const en: Record<string, string> = {
  'publish.open': 'Publish',
  'publish.title': 'Publish to the web',
  'publish.close': 'Close',
  'publish.loading': 'Loading the publish settings',
  'publish.switch': 'Publish this page',
  'publish.badge.live': 'Published',
  'publish.badge.gone': 'Taken down',
  'publish.anyoneSentence':
    'Anyone with the address can read this page. It stays out of search engines unless you turn indexing on.',
  'publish.address': 'Address',
  'publish.copy': 'Copy address',
  'publish.copied': 'Copied',
  'publish.regenerate': 'New address',
  'publish.openReader': 'Open as a visitor',
  'publish.addressLost':
    'The address was shown once, when you published this page, and is not stored. Make a new one if you need it again; the old one stops working.',
  'publish.gone': 'This page was taken down. Turning it back on restores the same address.',
  'publish.includeChildren': 'Publish the pages inside this one too',
  'publish.includeChildrenHint':
    'Each child page gets its own address. Turning this off takes them down with this page.',
  'publish.searchIndex': 'Let search engines index this page',
  'publish.searchIndexHint':
    'Off by default. While off, the page tells search engines not to index it.',
  'publish.properties': 'Properties',
  'publish.propertiesHint': 'Hidden by default. Tick one to show it to readers.',
  'publish.noProperties': 'This page has no properties to show.',
  'publish.expiry': 'Take down on a date',
  'publish.expiryHint':
    'The page stops answering at midnight on that date, in your workspace time zone. Leave it empty to keep it up.',
  'publish.privateCount':
    '{count, plural, zero {No blocks are marked private} one {One block is marked private} two {Two blocks are marked private} few {{count} blocks are marked private} many {{count} blocks are marked private} other {{count} blocks are marked private}}',
  'publish.rule.body': 'The title, icon, cover and body are visible.',
  'publish.rule.properties': 'Only the properties you tick are visible.',
  'publish.rule.cover': 'The cover and the first words make the share preview.',
  'publish.rule.comments': 'Comments, suggestions and version history are never visible.',
  'publish.rule.history': 'Backlinks are never visible.',
  'publish.rule.backlinks': 'A link to a page you have not published reads as plain text.',
  'publish.rule.privateBlocks': 'A private block and everything inside it are left out.',
  'publish.error.load': 'The publish settings could not be loaded.',
  'publish.error.save': 'That change did not save. Nothing was changed.',
  'publish.refusal.link_not_public':
    'Turn on "Anyone with the link" in Share first. Publishing needs the right to share the page.',
  'publish.refusal.page_locked': 'This page is locked. Unlock it to publish it.',
  'publish.refusal.children_choice_required':
    'Choose whether the pages inside this one publish too.',
  'publish.refusal.not_published': 'This page is not published.',
  'publish.refusal.invalid_expiry': 'That date is in the past. Choose a later date.',
  'publish.reader.empty': 'Nothing on this page is public yet.',
  'publish.reader.children': 'Pages inside this one',
  'publish.reader.gone': 'This page is not available',
  'publish.reader.goneHint': 'The address may have been taken down, or it may never have existed.',
  'publish.reader.unavailable': 'This page did not load',
  'publish.reader.unavailableHint':
    'The page may be fine. The connection or the server did not answer, so try again.',
  'publish.reader.retry': 'Try again',
  'publish.reader.themeLight': 'Light',
  'publish.reader.themeDark': 'Dark',
  'publish.reader.print': 'Print',
  'publish.reader.copyLink': 'Copy link',
  'publish.reader.copyHeading': 'Copy the link to this heading',
  'publish.reader.report': 'Report this page',
  'publish.reader.reportReason': 'What is wrong',
  'publish.reader.reportDetail': 'Anything else you want to add (optional)',
  'publish.reader.reportSend': 'Send report',
  'publish.reader.reportCancel': 'Cancel',
  'publish.reader.reportThanks': 'Thank you. The owners of this page will see your report.',
  'publish.reader.reportLimited': 'You have sent several reports already. Try again in an hour.',
  'publish.reader.reportFailed':
    'Your report did not go through. Check your connection and send it again.',
  'publish.reader.leakAction': 'This page cannot be shown here',
  'publish.reader.leakReason':
    'The page sent something that must not reach a visitor, so it was held back.',
  'publish.reader.leakNextStep':
    'Try again later. If it keeps happening, tell the owner of this page.',
  'publish.reader.reason.spam': 'Spam',
  'publish.reader.reason.abuse': 'Abuse or harassment',
  'publish.reader.reason.private': 'It shows something private',
  'publish.reader.reason.wrong': 'It is wrong or out of date',
  'publish.reader.reason.other': 'Something else',
}

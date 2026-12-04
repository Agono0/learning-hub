/**
 * Message keys owned by lane A16 for capture settings (spec 17.07). Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.settings.previewOffConsequence':
    'Captures save straight to your inbox, so you see them after they are saved, not before.',
  'capture.settings.previewFailed': 'The preview could not be shown. Your page was not saved.',
  'capture.settings.previewOffFailed': 'That capture failed. Nothing was saved.',
  'capture.settings.needs.screen': 'Allow screen capture to use this as a default.',
  'capture.settings.needs.page': 'Allow page access to use this as a default.',
  'capture.settings.rotationWarning':
    'Your capture address changes and the old one stops working after {hours} hours. Mail sent to the old address in that time is still kept.',
  'capture.settings.handwritingLowerQuality':
    'Handwriting is read less accurately than printed text. The image is always kept.',
  'capture.settings.installPack': 'Download the language pack to scan in this language.',
  'capture.settings.allSitesWarning':
    'Reading every site means the extension can see the address and title of any page you open. Turn it on only if you want to clip from anywhere.',
  'capture.console.noError': 'No error',
  'capture.console.parked': 'Waiting for you',
  'capture.console.discarded': 'Discarded. Nothing was saved.',
  'capture.console.code.offline': 'You are offline',
  'capture.console.code.server': 'The server had a problem',
  'capture.console.code.not_found': 'The item no longer exists',
  'capture.console.code.validation': 'This needs a small edit',
  'capture.console.code.unauthorized': 'You need to sign in again',
  'capture.console.code.timeout': 'It took too long',
  'capture.console.code.storage': 'Your storage is full',
  'capture.console.code.rate_limited': 'Too many captures at once',
  'capture.console.code.conflict': 'A newer version exists',
  'capture.console.code.too_large': 'This is too large to save',
  'capture.console.code.unknown': 'Something went wrong',
  'capture.console.parked.offline': 'Waiting for a connection',
  'capture.console.parked.server': 'Waiting for the server',
  'capture.console.parked.not_found': 'Needs you to choose again',
  'capture.console.parked.validation': 'Needs a small edit',
  'capture.console.parked.unauthorized': 'Waiting for you to sign in',
  'capture.console.parked.timeout': 'Waiting for a better connection',
  'capture.console.parked.storage': 'Waiting for space',
  'capture.console.parked.rate_limited': 'Waiting its turn',
  'capture.console.parked.conflict': 'Waiting for you to pick a version',
  'capture.console.parked.too_large': 'Needs you to make it smaller',
  'capture.console.parked.unknown': 'Waiting for you',
  // The capture address, its aliases, the sender lists and held mail (CST-005, EML-001..004).
  'capture.mail.title': 'Capture address',
  'capture.mail.consequence':
    'Mail sent here becomes a capture. Nothing else in your account is shared with it.',
  'capture.mail.loading': 'Loading…',
  'capture.mail.loadFailed': 'The capture address could not be loaded.',
  'capture.mail.actionFailed': 'That did not go through. Try again.',
  'capture.mail.noAddress': 'No address yet. Create one to start receiving mail.',
  'capture.mail.off':
    'Mail-in is not switched on for this deployment. Mail sent to an address here would not arrive, so there is no address to copy yet.',
  'capture.mail.copy': 'Copy address',
  'capture.mail.copied': 'Copied',
  'capture.mail.maskedHint': 'Only part of the address is shown. Copy gets the whole one.',
  'capture.mail.aliases': 'Aliases',
  'capture.mail.aliasLimit': 'You can have {max} aliases. Turn one off to add another.',
  'capture.mail.aliasLabel': 'Name this alias',
  'capture.mail.addAlias': 'Add an alias',
  'capture.mail.revoke': 'Turn off',
  'capture.mail.revoked': 'Off',
  'capture.mail.blockTitle': 'Blocked senders',
  'capture.mail.blockHint':
    'A blocked sender is refused at the server and nothing is stored. Add an address or a domain.',
  'capture.mail.allowTitle': 'Allowed senders',
  'capture.mail.allowHint':
    'An allowed sender still gets through on a busy day, and you are told once when a limit is hit.',
  'capture.mail.ruleItems': 'covers {count} senders',
  'capture.mail.ruleInput': 'Address or domain',
  'capture.mail.addRule': 'Add',
  'capture.mail.remove': 'Remove',
  'capture.mail.unblock': 'Unblock',
  'capture.mail.heldTitle': 'Held mail',
  'capture.mail.hold.daily-messages': 'Over the daily message limit.',
  'capture.mail.hold.daily-bytes': 'Over the daily storage limit.',
  'capture.mail.hold.sender-hourly': '{sender} sent more than the hourly limit.',
  'capture.mail.heldEmpty':
    'Nothing is held. Mail over your daily limit waits here instead of bouncing.',
  'capture.mail.release': 'Keep it',
  'capture.mail.delete': 'Delete',
  'capture.mail.abuse': '{count} messages refused in the last day.',
  // Changing the main address, once a day with a grace period (WFD-007 rule 7).
  'capture.mail.changeAddress': 'Change address',
  'capture.mail.rotateConfirm': 'Change it',
  'capture.mail.tooSoon': 'The address changes once a day. Try again tomorrow.',
  'capture.mail.cancel': 'Cancel',
  'capture.mail.createAddress': 'Create address',
  'capture.mail.retry': 'Try again',
}

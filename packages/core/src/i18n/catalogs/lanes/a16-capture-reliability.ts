/**
 * Message keys owned by lane A16 for capture reliability (spec 17.08). Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.reliability.stage.sanitize': 'The page could not be prepared, so nothing was saved.',
  'capture.reliability.stage.store': 'The file could not be stored, so nothing was saved.',
  'capture.reliability.stage.enrich': 'The item was saved and will be completed shortly.',
  'capture.reliability.updateRequired':
    'Update the extension to keep capturing. Version {minimum} or newer is needed.',
  'capture.reliability.defaultedField':
    'A field this version does not send took its default, and the item records that.',
  'capture.reliability.heldUntilUpdate': 'Waiting until the extension updates.',
  'capture.reliability.mergeUndo': 'Merged with another clip. You can undo this for {hours} hours.',
  'capture.reliability.mergedFromOtherDevice': 'Merged with a clip from another device.',
  'capture.reliability.storageFreed': 'Cleared cached files to make room, then saved your capture.',
  'capture.reliability.storageRefused': 'Not enough space: {needed} needed, {available} available.',
  'capture.reliability.retryManual': 'Moved to the front of the queue.',
  'capture.reliability.lostAccess': 'You no longer have access to the destination.',
  'capture.reliability.destinationGone': 'The destination was deleted, so this went to your inbox.',
  'capture.reliability.staleQueue': 'This capture is more than {days} days old. Send it now?',
  'capture.reliability.reconnectSummary':
    'Back online: {sent} sent, {merged} merged, {parked} waiting, {skipped} moved.',
  'capture.reliability.failure.network': 'You are offline, so this capture is waiting.',
  'capture.reliability.action.network': 'It will retry when you are back online.',
  'capture.reliability.failure.auth': 'Your session ended. Sign in to save this.',
  'capture.reliability.action.auth': 'Sign in, then retry.',
  'capture.reliability.failure.size': 'This is too large to save.',
  'capture.reliability.action.size': 'Try a smaller file or a shorter selection.',
  'capture.reliability.failure.type': 'This kind of file cannot be saved yet.',
  'capture.reliability.action.type': 'Save the link instead.',
  'capture.reliability.failure.permission':
    'Learning HUB does not have permission to read this page.',
  'capture.reliability.action.permission': 'Allow access, then capture again.',
  'capture.reliability.failure.storage': 'Your storage is full.',
  'capture.reliability.action.storage': 'Free some space.',
  'capture.reliability.failure.parse': 'This file could not be read.',
  'capture.reliability.action.parse': 'Open the file and copy what you need.',
  'capture.reliability.failure.rate_limit': 'Too many captures at once. This one waits its turn.',
  'capture.reliability.action.rate_limit': 'Wait a minute.',
  'capture.reliability.failure.server': 'The server had a problem. Your capture is kept.',
  'capture.reliability.action.server': 'Try again in a moment.',
  'capture.reliability.held.numbers':
    'Not saved. This capture needs {needed} and the device has {available} free, even after clearing {freed} of offline cache.',
  'capture.reliability.held.numbersNoCache':
    'Not saved. This capture needs {needed} and the device has {available} free.',
  'capture.reliability.held.copy': 'Copy text',
  'capture.reliability.held.copied': 'Copied',
  'capture.reliability.held.retry': 'Retry now',
  'capture.reliability.held.retryHint': 'It retries by itself once the device has room again.',
  'capture.reliability.queueFull':
    'The offline queue is full ({max} items). Nothing was lost; send or delete items first.',
  'capture.reliability.cacheFreed': 'Cleared {freed} of offline cache to make room.',
}

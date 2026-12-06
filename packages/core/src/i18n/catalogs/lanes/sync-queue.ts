/**
 * Message keys for the offline queue list (spec 12.22 HIS-280 to HIS-282): the settings section that
 * shows what is waiting to sync, why a row is stuck and the one action that clears it.
 *
 * Every word a person reads is here, in both locales. The states and the reasons are closed sets in
 * core (`sync/queue-reasons.ts`, `pages/offline-queue.ts`), so this file is the only place their
 * words live: a reason with no sentence here would be a row that says nothing.
 */
export const en: Record<string, string> = {
  'syncQueue.title': 'Waiting to sync',
  'syncQueue.subtitle': 'Changes on this device that have not reached the server yet.',
  'syncQueue.deviceNote': 'This list lives on your device, so it reads the same with no connection.',
  'syncQueue.empty': 'Nothing is waiting. Every change has been saved.',
  'syncQueue.emptyFiltered': 'No change is in this state.',
  'syncQueue.count': '{count, plural, =0 {No changes} one {# change} other {# changes}}',
  'syncQueue.hidden': '{count, plural, one {# more not shown} other {# more not shown}}',
  'syncQueue.capped':
    'Showing the oldest {shown}. The rest are counted, not dropped: nothing leaves the queue because the list stopped drawing it.',
  'syncQueue.filter.all': 'All',
  'syncQueue.filter.queued': 'Queued',
  'syncQueue.filter.sending': 'Sending',
  'syncQueue.filter.retrying': 'Retrying',
  'syncQueue.filter.failed': 'Failed',
  'syncQueue.filter.conflict': 'Conflict',
  'syncQueue.filterLabel': 'Show only one state',
  'syncQueue.kind.create': 'New',
  'syncQueue.kind.edit': 'Edited',
  'syncQueue.kind.delete': 'Deleted',
  'syncQueue.kind.comment': 'Comment',
  'syncQueue.state.queued': 'Queued',
  'syncQueue.state.sending': 'Sending',
  'syncQueue.state.retrying': 'Retrying',
  'syncQueue.state.failed': 'Failed',
  'syncQueue.state.conflict': 'Conflict',
  'syncQueue.queuedAt': 'Queued {when}',
  'syncQueue.timeUnknown': 'Queued time was not recorded',
  'syncQueue.noName': 'An item you can no longer open',
  'syncQueue.nameUnknown': 'This change did not record the item name',
  'syncQueue.rowTitle': '{kind} {name}',
  'syncQueue.reason.offline': 'There is no connection. This sends by itself when one returns.',
  'syncQueue.reason.sessionExpired': 'Your session ended. Sign in again to send this.',
  'syncQueue.reason.permissionLost': 'You no longer have permission in {workspace}. Ask its owner.',
  'syncQueue.reason.permissionLostNoWorkspace':
    'You no longer have permission to change this. Ask the owner of the workspace.',
  'syncQueue.reason.objectDeleted': 'The item was deleted elsewhere. There is nothing left to send.',
  'syncQueue.reason.payloadTooLarge': 'This change is {size} and the limit is {limit}. Make it smaller.',
  'syncQueue.reason.serverRefused': 'The server refused this change. You can send it again.',
  'syncQueue.reason.unknown': 'Something refused this change. The code is {code}.',
  'syncQueue.reason.unknownNoCode': 'Something refused this change and left no code.',
  'syncQueue.action.wait': 'Wait for a connection',
  'syncQueue.action.signIn': 'Sign in again',
  'syncQueue.action.askOwner': 'Ask the owner',
  'syncQueue.action.discard': 'Discard it',
  'syncQueue.action.reduce': 'Make it smaller',
  'syncQueue.action.retry': 'Try again',
  'syncQueue.copyCode': 'Copy the code',
  'syncQueue.copied': 'Copied',
  'syncQueue.copyFailed': 'Could not copy. Select the code and copy it by hand',
  'syncQueue.codeLabel': 'Error code',
  'syncQueue.stuck':
    '{count, plural, one {# change has been waiting more than a day} other {# changes have been waiting more than a day}}',
  'syncQueue.stuckHint': 'The oldest one is first in the list.',
  'syncQueue.actionFor': 'Action for this change: {action}',
  'syncQueue.oneRowOnly': 'A retry sends this change alone; the others keep their place.',
  'syncQueue.size': '{size}',
}

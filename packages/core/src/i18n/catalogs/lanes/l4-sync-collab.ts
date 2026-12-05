/**
 * Message keys owned by L4 collaboration, history, sync, local sync (spec 09, 12, 26). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'deletions.title': 'Deletion log',
  'deletions.subtitle': 'Everything deleted in the last 30 days, with what can still be restored.',
  'deletions.search.label': 'Search the log',
  'deletions.search.placeholder': 'Search by title...',
  'deletions.search.action': 'Search',
  'deletions.export': 'Export CSV',
  'deletions.empty.title': 'Nothing deleted',
  'deletions.empty.body': 'Deletions from the last 30 days will appear here.',
  'deletions.empty.search': 'No deletion matches that search.',
  'deletions.error.title': 'Deletion log unavailable',
  'deletions.error.body': 'The deletion log could not be loaded. Try again.',
  'deletions.export.failed': 'The export did not download',
  'deletions.export.failed.body': 'Nothing was saved. The log is still here; run the export again.',
  'deletions.refused.title': 'The deletion log could not be listed',
  'deletions.refused.body':
    'The server answered that it could not read the log. This is not an empty log.',
  'deletions.permanent': 'Deleted permanently',
  'deletions.daysLeft':
    '{n, plural, zero {no days} one {# day} two {# days} few {# days} many {# days} other {# days}} left',
  'deletions.retention':
    'Newest first. Each restorable item shows the days left in its 30-day window.',
  'deletions.restorable': 'Restorable',
  'deletions.type.page': 'Page',
  'deletions.type.deck': 'Deck',
  'deletions.type.note': 'Note',
  'deletions.type.canvas': 'Canvas',
  'nearby.title': 'Nearby devices',
  // A device that fell behind the stream missed changes from the other device. Said as what
  // happened to the reader's data, not as a cursor problem.
  'nearby.held.gap':
    'Some changes from your other devices did not arrive. This device will pick them up the next time it syncs.',
  // The queue behind that warning: how much is still waiting, and a way to ask again now.
  'nearby.held.title': 'History still arriving',
  'nearby.held.waiting': '{count, plural, one {Waiting on # item} other {Waiting on # items}}',
  'nearby.held.none': 'Nothing is waiting.',
  'nearby.held.check': 'Check now',
  'nearby.held.reason': 'Reason: {reason}',
  // What a merge decided, kept after the session that decided it (LSYN-033).
  'nearby.conflicts.title': 'Merge conflicts',
  'nearby.conflicts.line': '{table} · {field} · {time}',
  'nearby.conflicts.keepLocal': 'Keep mine',
  'nearby.conflicts.keepRemote': 'Keep theirs',
  'nearby.conflicts.keepBoth': 'Keep both',
  // What the sync history costs on this device, and what can be done about it (LSYN-030).
  'nearby.historyStorage.title': 'Sync history',
  'nearby.historyStorage.line':
    '{events, plural, one {# event} other {# events}} and {sessions, plural, one {# session} other {# sessions}} kept on this device',
  'nearby.historyStorage.recent':
    '{count, plural, one {# history entry} other {# history entries}} added in the last {days, plural, one {# day} other {# days}}',
  'nearby.historyStorage.attention':
    '{count, plural, one {# paired device needs attention} other {# paired devices need attention}}',
  'nearby.historyStorage.gap':
    'A listener lost its place: the history was trimmed past its cursor.',
  'nearby.historyStorage.search.label': 'Search the sync history',
  'nearby.historyStorage.search.action': 'Search',
  'nearby.historyStorage.search.found':
    '{count, plural, one {# match in the sync history} other {# matches in the sync history}}',
  'nearby.historyStorage.clear': 'Clear sync history',
  'nearby.historyStorage.clear.title': 'Clear the sync history?',
  'nearby.historyStorage.clear.body':
    'This forgets {events, plural, one {# event} other {# events}} and {sessions, plural, one {# session} other {# sessions}} on this device. Your synced content is not touched.',
  'nearby.historyStorage.clear.confirm': 'Clear it',
  'nearby.historyStorage.clear.cancel': 'Keep it',
  'nearby.preview.line':
    'A sync now would offer {rows, plural, one {# row} other {# rows}} across {tables, plural, one {# table} other {# tables}}',
  'nearby.subtitle':
    'Pair another device to sync content directly over your local network. Nothing leaves your home network.',
  'nearby.loading': 'Loading devices',
  'nearby.pair.open': 'Pair a device',
  'nearby.pair.title': 'Pair a device',
  'nearby.pair.choose': 'Show a code on this device, or enter the code the other device shows.',
  'nearby.pair.show': 'Show a code',
  'nearby.pair.enter': 'Enter a code',
  'nearby.pair.show.title': 'Enter this code on the other device',
  'nearby.pair.show.hint': 'The code works once and expires in two minutes.',
  'nearby.pair.code.label': 'Pairing code',
  'nearby.pair.expiresIn': 'Expires in {seconds} seconds',
  'nearby.pair.expired': 'The code expired. Start a new pairing.',
  'nearby.pair.locked': 'Too many wrong entries. Start a new pairing.',
  'nearby.pair.mismatch':
    'That code is not right. {n, plural, zero {no tries} one {# try} two {# tries} few {# tries} many {# tries} other {# tries}} left.',
  'nearby.pair.enter.title': 'Enter the code from the other device',
  'nearby.pair.enter.code': 'Code',
  'nearby.pair.enter.name': 'Device name',
  'nearby.pair.enter.nameHint': 'How this device will appear in the other device list.',
  'nearby.pair.enter.deviceId': 'Device ID',
  'nearby.pair.enter.deviceIdHint':
    'The other device shows this. Discovery fills it in once local network discovery is on.',
  'nearby.pair.enter.action': 'Pair',
  'nearby.pair.cancel': 'Cancel',
  'nearby.pair.error': 'The pairing did not go through. Try again.',
  'nearby.pair.confirmed': 'Paired with {name}.',
  'pairing.failed.expired': 'The code expired before it was entered.',
  'pairing.failed.locked': 'Too many wrong entries.',
  'pairing.failed.mismatch': 'That code is not right.',
  'pairing.failed.peerLeft': 'The other device stopped waiting.',
  'pairing.failed.unsupportedVersion':
    'These two versions cannot pair. Update the older app first.',
  'pairing.failed.permissionDenied':
    'This device is not allowed to pair right now. Check the device key settings.',
  'pairing.failed.cancelled': 'Pairing was cancelled.',
  'pairing.failed.generic': 'Pairing did not go through. Nothing was paired.',
  'pairing.retry.sameCode': 'The code still works. Try it again.',
  'pairing.retry.newCode': 'Show a new code to start again.',
  'pairing.fallback.qr': 'If typing is the problem, scan the code from the other device instead.',
  'pairing.failed.help':
    'Still not working? Check that both devices are on the same network, then try again.',
  'nearby.devices.title': 'Trusted devices',
  'nearby.devices.empty.title': 'No paired devices yet',
  'nearby.devices.empty.body': 'Pair a device to see it here and sync with it.',
  'nearby.devices.neverSynced': 'Not synced yet',
  'nearby.devices.lastSync': 'Last synced {time}',
  'nearby.devices.revoked': 'Pairing revoked',
  'nearby.devices.rename': 'Rename',
  'nearby.devices.rename.label': 'Name on this device',
  'nearby.devices.rename.save': 'Save',
  'nearby.devices.rename.cancel': 'Cancel',
  'nearby.devices.revoke': 'Revoke',
  'nearby.devices.revoke.title': 'Revoke the pairing with {name}?',
  'nearby.devices.revoke.body':
    'This device stops syncing with it. Content already synced stays where it is, on both devices.',
  'nearby.devices.revoke.confirm': 'Revoke pairing',
  'nearby.devices.revoke.cancel': 'Keep pairing',
  'nearby.error.title': 'Nearby devices did not load',
  'nearby.error.body': 'Check the connection and try again.',
  'nearby.retry': 'Try again',
  'nearby.session.start': 'Sync now',
  'nearby.session.join': 'Join',
  'nearby.sync.versionMismatch': 'Those two versions cannot sync. Update the older one first.',
  'nearby.session.active.title': 'Sync in progress',
  'nearby.session.state.connecting': 'Connecting',
  'nearby.session.state.connected': 'Connected',
  'nearby.session.state.exchanging': 'Exchanging changes',
  'nearby.session.state.merging': 'Merging changes',
  'nearby.session.received': 'received {bytes}',
  'nearby.session.sent': 'sent {bytes}',
  'nearby.session.cancel': 'Cancel sync',
  'nearby.session.cancelled': 'Sync with {name} was cancelled.',
  'nearby.session.done': 'Sync with {name} finished in {duration}. {changes} changes merged.',
  'nearby.session.duration': '{seconds} seconds',
  'nearby.session.stage.connect': 'connecting',
  'nearby.session.stage.authenticate': 'verifying the devices',
  'nearby.session.stage.transfer': 'transferring changes',
  'nearby.session.stage.merge': 'merging changes',
  'nearby.session.failedRetry': 'Sync with {name} stopped while {stage}. You can try again.',
  'nearby.session.failedNoRetry':
    'Sync with {name} stopped while {stage}. Check the sync log before trying again.',
  'nearby.session.alreadyActive': 'A sync with {name} is already running.',
  'nearby.session.queued': 'Waiting to sync with {name}. Place {n} in the queue.',
  'nearby.session.hosting':
    'Waiting for {name} to connect. This device is announcing itself on the network.',
  'nearby.session.hostingNoAnnounce':
    'Ready for {name}, but nothing is announcing this device on the network yet. Open the app on that device on the same network.',
  'nearby.session.limited':
    'That device tried again too soon after the last sync. Try again in a minute.',
  'nearby.session.startError': 'The sync could not start. Try again.',
  'nearby.sync.run': 'Sync now',
  'nearby.hosting.title': 'Hosting on this device',
  'nearby.hosting.line': 'Serving {name} on port {port}.',
  'nearby.hosting.stop': 'Stop hosting',
  'nearby.history.title': 'Recent syncs',
  'nearby.history.done':
    '{count, plural, zero {no changes} one {# change} two {# changes} few {# changes} many {# changes} other {# changes}}',
  'nearby.history.failed': 'Did not finish',
  'nearby.devices.lastResult':
    '{count, plural, zero {no changes} one {# change} two {# changes} few {# changes} many {# changes} other {# changes}} last sync',
  'nearby.sync.done': 'Synced: {inserted} added, {updated} updated.',
  'nearby.sync.resumed':
    'Picked up where it stopped: {count, plural, zero {no parts reused} one {# part reused} two {# parts reused} few {# parts reused} many {# parts reused} other {# parts reused}}, {inserted} added, {updated} updated.',
  'nearby.sync.failed': 'The sync did not finish. Try again.',
  'nearby.sync.noKey': 'This device has to pair again before it can sync.',
  'nearby.sync.noAddress': 'No address for that device yet. Scan once, or start a session on it.',
  'nearby.sync.unreachable': 'That device did not answer. Check it is on and on this network.',
  'nearby.session.error': 'The sync did not go through. Try again.',
  'nearby.devices.syncMode': 'Sync: {mode}',
  'nearby.devices.mode.manual': 'when I ask',
  'nearby.devices.mode.on_meeting': 'when the devices meet',
  'nearby.devices.mode.scheduled': 'on a schedule',
}

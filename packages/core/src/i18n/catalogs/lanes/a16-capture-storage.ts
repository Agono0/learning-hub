/**
 * Message keys owned by lane A16 for the capture storage row and the handoff size in diagnostics
 * (spec 17.41 OFL-002, CAP-5). Add this lane's keys here, in both locales, and nowhere else. Keys
 * must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.storage.value':
    '{used, number} {usedUnit} of {total, number} {totalUnit} used',
  'capture.storage.unit.b': 'B',
  'capture.storage.unit.kb': 'KB',
  'capture.storage.unit.mb': 'MB',
  'capture.storage.unit.gb': 'GB',
  'capture.storage.unit.tb': 'TB',
  'capture.storage.unknown': 'This browser does not report how much storage is used.',
  'capture.storage.consequence':
    'Captures stay on this device until they send. If it fills up, a new capture is held in this page only.',
  'capture.storage.warnConsequence':
    'Storage is {percent}% full. Clear the offline cache now so new captures can still be saved.',
  'capture.storage.clear': 'Clear offline cache',
  'capture.storage.openShare': 'Open the offline cache controls',
  'capture.storage.freed': 'Cleared. Freed {size}.',
  'capture.storage.clearedNoChange': 'Cleared. The browser has not reported any freed space yet.',
  'capture.storage.clearUnavailable': 'There is no offline cache to clear on this device.',
  'capture.diagnostics.outboxSize': 'Outbox: {size} held on this device.',
  'capture.diagnostics.handoffSize': 'Share handoff: {size} held on this device.',
  // S22: the reconnect summary line for the outbox drain (was a literal in reconcile.ts).
  'capture.storage.reconnect.summary':
    '{sent, plural, one {# sent} other {# sent}}, {waiting, plural, one {# waiting} other {# waiting}}, {failed, plural, one {# failed} other {# failed}}, {merged, plural, one {# merged} other {# merged}}',
  'capture.storage.reconnect.summaryReason':
    '{sent, plural, one {# sent} other {# sent}}, {waiting, plural, one {# waiting} other {# waiting}}, {failed, plural, one {# failed ({reason})} other {# failed ({reason})}}, {merged, plural, one {# merged} other {# merged}}',
  'capture.storage.reconnect.reason.tooLarge': 'too large',
  'capture.storage.reconnect.reason.rejected': 'rejected',
}

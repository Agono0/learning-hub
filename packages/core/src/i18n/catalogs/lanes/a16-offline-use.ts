/**
 * Message keys owned by lane 16.71 for offline use across the app (OFS-001 to OFS-007).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a16.offline.level.full': 'Works offline',
  'a16.offline.level.limited': 'Works offline with limits',
  'a16.offline.level.unavailable': 'Needs a connection',
  'a16.offline.reason.captureQueued':
    'Captures are kept on this device and sent when you are back online.',
  'a16.offline.reason.searchLocalOnly': 'Search covers what is already downloaded on this device.',
  'a16.offline.reason.aiNeedsNetwork': 'The assistant needs a connection to answer.',
  'a16.offline.reason.syncWaitsForNetwork':
    'Changes are kept here and sync when you are back online.',
  'a16.offline.reason.collabNeedsNetwork': 'Studying together needs a connection.',
  'a16.offline.reason.marketplaceNeedsNetwork': 'Browsing the marketplace needs a connection.',
  'a16.offline.index.ready': 'Search index ready, built {builtAt}',
  'a16.offline.index.building': 'Building the search index',
  'a16.offline.index.stale': 'Search index is out of date, built {builtAt}',
  'a16.offline.index.missing': 'No search index on this device yet',
  'a16.offline.downloads.total':
    '{count, plural, zero {no items on this device} one {# item on this device} two {# items on this device} few {# items on this device} many {# items on this device} other {# items on this device}}',
  'a16.offline.downloads.wifiOnly': 'Waiting for Wi Fi, because downloads are set to Wi Fi only.',
  'a16.offline.downloads.open': 'Open',
  'a16.offline.downloads.again': 'Download again',
  'a16.offline.downloads.remove': 'Remove from this device',
  'a16.offline.stale.fresh':
    'Updated {units, plural, =0 {just now} one {# minute ago} other {# minutes ago}}',
  'a16.offline.stale.hours': 'Updated {units, plural, one {# hour ago} other {# hours ago}}',
  'a16.offline.stale.days': 'Updated {units, plural, one {# day ago} other {# days ago}}',
  'a16.offline.stale.weeks': 'Updated {units, plural, one {# week ago} other {# weeks ago}}',
  'a16.offline.stale.unknown': 'Update time unknown',
  'a16.offline.stale.zone': 'Times are shown in {zone}',
  'a16.offline.label.offline': 'Offline',
  'a16.offline.errors.readNeedsNetwork': 'This needs a connection. Nothing was changed.',
  'a16.offline.errors.willSend': 'Saved on this device. It will send when you are back online.',
  'a16.offline.errors.oneWaiting': '1 change waiting to send',
  'a16.offline.errors.manyWaiting':
    '{count, plural, zero {no changes waiting to send} one {# change waiting to send} two {# changes waiting to send} few {# changes waiting to send} many {# changes waiting to send} other {# changes waiting to send}}',
  'a16.offline.reconnect.lowBattery': 'Syncing waits for a charger, to save the battery.',
  'a16.offline.reconnect.summary': '{sent} sent, {failed} failed',
  // The outbox drain's own two lines: the count while it runs, and the one line when it stops.
  'a16.offline.drain.progress': '{done} of {total}',
  'a16.offline.drain.saved':
    '{count, plural, zero {# saved} one {# saved} two {# saved} few {# saved} many {# saved} other {# saved}}',
  'a16.offline.drain.failed':
    '{count, plural, zero {# failed} one {# failed} two {# failed} few {# failed} many {# failed} other {# failed}}',
  'a16.offline.reconnect.summaryConflicts':
    '{sent} sent, {failed} failed, {conflicts} needing your choice',
}

/**
 * Message keys owned by L6c capture surfaces (spec 17.1, 17.34, 17.40, 17.65): the share target,
 * scan safety card and the offline capture outbox. Add this lane's keys here, in both locales, and
 * nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l6c.subtitle':
    'Save a shared link or text to your inbox, check a scanned code before you open it, and see what waits to send.',
  'l6c.share.save': 'Save to inbox',
  'l6c.share.saved': 'Saved. It is in your inbox.',
  'l6c.share.queued': 'Saved on this device. It will be sent when you are online.',
  'l6c.share.held':
    'Not saved: this device refused the write, most likely because its storage is full. The text stays on this screen only, so copy it before you leave.',
  'l6c.scan.title': 'Check a scanned code',
  'l6c.scan.hint': 'Paste the text your scanner app read. Nothing is opened or looked up.',
  'l6c.scan.input': 'Scanned text',
  'l6c.scan.host': 'Host',
  'l6c.scan.kind.url': 'Web link',
  'l6c.scan.kind.wifi': 'Wi-Fi network',
  'l6c.scan.kind.contact': 'Contact card',
  'l6c.scan.kind.isbn': 'Book code (ISBN)',
  'l6c.scan.kind.ean': 'Product code (EAN)',
  'l6c.scan.kind.text': 'Plain text',
  'l6c.scan.kind.blocked': 'Blocked',
  'l6c.scan.blocked':
    'This code starts with a scheme that can run code or read files. It is not saved or opened.',
  'l6c.scan.clean': 'No warning. This is not a guarantee the site is safe.',
  'l6c.scan.listNote': 'The warning list is short and incomplete.',
  'l6c.scan.w.shortener': 'Shortened link: the real destination is hidden.',
  'l6c.scan.w.punycode': 'The host uses encoded characters that can imitate another site.',
  'l6c.scan.w.ip_host': 'The link goes to a numeric address, not a site name.',
  'l6c.scan.w.insecure_http': 'The link is not encrypted (http).',
  'l6c.scan.w.credentials_in_url': 'The link contains a user name or password.',
  'l6c.scan.w.non_default_port': 'The link uses an unusual port.',
  'l6c.scan.copy': 'Copy',
  'l6c.scan.copied': 'Copied',
  'l6c.scan.copyFailed': 'Could not copy. Allow clipboard access and try again.',
  'l6c.scan.open': 'Open link',
  'l6c.scan.wifiNote': 'Only the network name is kept. The password is never saved.',
  'l6c.scan.title.label': 'Title (optional)',
  'l6c.outbox.title': 'Waiting to send',
  'l6c.outbox.empty': 'Nothing is waiting.',
  'l6c.outbox.waiting': 'Waiting to send',
  'l6c.outbox.sending': 'Sending',
  'l6c.outbox.failed': 'Could not send',
  'l6c.outbox.retryAll': 'Retry all',
  'l6c.outbox.delete': 'Delete',
  'l6c.offline.title': 'Offline data',
  'l6c.offline.body':
    'Pages and read-only data you opened are kept on this device so the app opens without a connection. Searches and writes are never cached.',
  'l6c.offline.clear': 'Clear offline data',
  'l6c.offline.cleared': 'Offline data cleared. Items waiting to send were kept.',
  'l6c.offline.unavailable': 'Offline storage is not active in this browser.',
}

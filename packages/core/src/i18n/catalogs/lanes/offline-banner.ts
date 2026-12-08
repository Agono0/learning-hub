/**
 * English for `apps/web/src/ui/offline-banner-strings.ts`, the offline banner (spec 16.76 UIC-003
 * rule 6, acceptance "the banner and dismiss label show in Arabic"). Keys are prefixed
 * `offlineBanner.`; the module that paints them reads them as written. Each notice is two keys
 * because the title is the strong half and the body explains it, and the banner has two notices:
 * the reader's link is down, and our server is not answering.
 */
export const en: Record<string, string> = {
  'offlineBanner.title': "You're offline.",
  'offlineBanner.body':
    'Saved data still works. Changes that need the server will show an error until you reconnect.',
  'offlineBanner.dismiss': 'Dismiss offline notice',
  'offlineBanner.serverTitle': "The server isn't answering.",
  'offlineBanner.serverBody':
    "You're connected, but this app's server is not responding. Saved data still works; changes will fail until it answers again.",
  'offlineBanner.serverDismiss': 'Dismiss server notice',
}

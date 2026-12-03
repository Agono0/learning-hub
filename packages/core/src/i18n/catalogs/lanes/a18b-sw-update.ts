/**
 * Message keys owned by PWS-003: a waiting service worker is announced, never
 * applied by itself, and the reload happens only when the reader asks and
 * nothing is in flight.
 *
 * `pws.update.ready` and `pws.update.announced` are not free names: they are the
 * keys `decideUpdate` and `updateAnnouncement` in
 * `packages/core/src/platform/sw-update.ts` return, so the catalog has to carry
 * exactly those names or the module's decision names a string nobody has.
 */
export const en: Record<string, string> = {
  'pws.update.ready': 'A new version of Learning HUB is ready',
  'pws.update.announced': 'A new version is ready. It applies when you reload, never on its own.',
  'pws.update.reload': 'Reload',
  'pws.update.later': 'Not now',
  'pws.update.deferred': 'It will switch over once you finish what you are working on.',
}

export const ar: Record<string, string> = {
  'pws.update.ready': 'نسخة جديدة من Learning HUB جاهزة',
  'pws.update.announced': 'نسخة جديدة جاهزة، وتُطبَّق عند إعادة التحميل، لا من تلقاء نفسها.',
  'pws.update.reload': 'أعد التحميل',
  'pws.update.later': 'ليس الآن',
  'pws.update.deferred': 'ستنتقل النسخة الجديدة بعد أن تُنهي ما تعمل عليه.',
}

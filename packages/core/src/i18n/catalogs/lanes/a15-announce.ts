/**
 * Message keys owned by lane A15 for screen reader announcements (spec 16.52). Add this lane's keys
 * here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'announce.offline': 'You are offline, changes will not save',
  'announce.online': 'Back online',
}

export const ar: Record<string, string> = {
  'announce.offline': 'أنت غير متصل، لن تُحفظ التغييرات',
  'announce.online': 'عدت متصلاً',
}

/**
 * Message keys owned by spec 16.46 (shared devices and profiles). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privacy.profiles.switch': 'Switch profile',
  'privacy.guest.banner': 'Guest mode. Nothing is saved on this device.',
  'privacy.notify.generic': 'Learning HUB has something for you',
  'privacy.notify.titlesRisk':
    'On a shared device anyone holding it can read a notification title, so titles are off unless you turn them on.',
}

export const ar: Record<string, string> = {
  'privacy.profiles.switch': 'تبديل الملف الشخصي',
  'privacy.guest.banner': 'وضع الزائر. لا يُحفظ شيء على هذا الجهاز.',
  'privacy.notify.generic': 'لدى Learning HUB شيء لك',
  'privacy.notify.titlesRisk':
    'على جهاز مشترك يستطيع أي شخص يحمله قراءة عنوان الإشعار، لذا العناوين مغلقة ما لم تُشغّلها.',
}
